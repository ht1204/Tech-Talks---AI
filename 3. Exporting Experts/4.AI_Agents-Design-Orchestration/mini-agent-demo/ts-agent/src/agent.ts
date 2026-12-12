/**
 * FixBot — the ReAct agent loop (TypeScript port).
 *
 *     Thought  ->  Action  ->  Observation  ->  Thought  ->  ...  ->  Final Answer
 *
 * A linear workflow would run a fixed script (read -> patch -> test) exactly
 * once. An agent decides *what to do next* after every observation, which is
 * why it can recover from a bad first fix: the failing test becomes feedback
 * for the next thought.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { MockLLM, type ChatMessage, type LLMClient } from "./llm.js";
import { TOOL_NAMES, ToolSet, toolsBlock } from "./tools.js";
import * as rpt from "./report.js";

const MAX_OBSERVATION_CHARS = 4000;
const QA_REVISION_BUDGET = 2;

const SYSTEM_PROMPT = `You are FixBot, an autonomous software-engineering agent.
You receive a bug ticket and must fix the {lang} implementation inside the
task folder, verified by the unit test suite.

TOOLS (your "skills" — a production system would serve them over MCP):
{tools}

You operate in a strict ReAct loop. Every reply is EXACTLY ONE of:

Thought: <short reasoning about what to do next and why>
Action: <tool name from the list above>
Action Input: <a single JSON object with the tool arguments>

Or, when the mission is complete:

Thought: <why the mission is complete>
Final Answer: <2-3 sentences for the status report>

Rules:
1. Establish a red baseline first: call run_tests before touching any code.
2. Read the relevant file before fixing it. Paths are relative to the task
   root: {task_root}
3. apply_fix receives the FULL new file content, never a partial snippet.
4. Apply the minimal change that satisfies every acceptance criterion.
5. After every fix, run_tests again. If tests still fail, study the failing
   assertions — they are your feedback loop — and iterate.
6. Never edit the test files. Fix the source code.
7. You have at most {max_iters} iterations. Finish with Final Answer.

The language under fix for this run is: {lang}`;

const QA_SYSTEM_PROMPT = `You are the QA agent reviewing the work of a developer agent.
You receive: the ticket, the original code, the patched code and the final
test run. Assess whether the acceptance criteria are met and whether the
change is safe and minimal.

Reply on the first line with exactly APPROVE or REJECT, followed by a short
justification (2-4 sentences). Reject only when acceptance criteria are
unmet, tests are failing, or the change is risky/unjustified.`;

export type Brain = MockLLM | LLMClient;

type Parsed =
  | { kind: "final"; answer: string }
  | { kind: "action"; thought: string; tool: string; args: Record<string, unknown> }
  | { kind: "unparsed"; text: string };

/** Split one LLM reply into a final answer or an action. Tolerates code fences. */
export function parseResponse(raw: string): Parsed {
  const text = raw
    .trim()
    .replace(/```(?:json)?|```/g, "")
    .trim();

  const final = text.match(/Final Answer:\s*([\s\S]+)/);
  if (final) return { kind: "final", answer: final[1].trim() };

  const action = text.match(/Action:\s*([A-Za-z_]+)/);
  const thought = text.match(/Thought:\s*([\s\S]*?)(?=\nAction:|$)/);
  if (action) {
    const args: Record<string, unknown> = {};
    const argBlock = text.match(/Action Input:\s*([\s\S]+)$/);
    if (argBlock) Object.assign(args, safeJson(argBlock[1].trim()));
    return {
      kind: "action",
      thought: thought ? thought[1].trim() : "",
      tool: action[1],
      args,
    };
  }
  return { kind: "unparsed", text };
}

function safeJson(block: string): Record<string, unknown> {
  const tryParse = (candidate: string): Record<string, unknown> | null => {
    try {
      const value = JSON.parse(candidate);
      return typeof value === "object" && value !== null ? value : null;
    } catch {
      return null;
    }
  };
  return tryParse(block) ?? tryParse(block.slice(block.indexOf("{"), block.lastIndexOf("}") + 1)) ?? {};
}

/** Human-friendly one-liner parsed from a run_tests observation. */
export function summarizeTests(observation: string): string {
  const status = observation.match(/status=(\w+)/);
  let label = status ? status[1] : "UNKNOWN";
  const parts: string[] = [];
  const passed = observation.match(/(\d+)\s+passed/) ?? observation.match(/pass\s+(\d+)/);
  if (passed) parts.push(`${passed[1]} passed`);
  const failed = observation.match(/(\d+)\s+failed/) ?? observation.match(/fail\s+(\d+)/);
  if (failed) parts.push(`${failed[1]} failed`);
  if (parts.length) label += ` (${parts.join(", ")})`;
  return label;
}

export function parseTicketMeta(ticketText: string): { ticketId: string; difficulty: string } {
  const first = ticketText.trim().split(/\r?\n/)[0] ?? "UNKNOWN";
  const ticketId = first.replace(/^#\s*/, "").split(/\s+/)[0] || "UNKNOWN";
  const difficulty = ticketText.match(/\*\*Difficulty:\*\*\s*(\w+)/);
  return { ticketId, difficulty: difficulty ? difficulty[1] : "unknown" };
}

function fileIfExists(filePath: string): string | null {
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

export class Agent {
  readonly llm: Brain;
  readonly ticketPath: string;
  readonly taskRoot: string;
  readonly lang: string;
  maxIters: number;
  readonly tools: ToolSet;
  readonly ticketText: string;
  readonly meta: { ticketId: string; difficulty: string };
  private readonly system: string;
  private readonly messages: ChatMessage[] = [];
  readonly trace: string[] = [];
  iterations = 0;
  testObservations: string[] = [];

  constructor(llm: Brain, ticketPath: string, lang: string, maxIters: number) {
    this.llm = llm;
    this.ticketPath = path.resolve(ticketPath);
    this.taskRoot = path.dirname(this.ticketPath);
    this.lang = lang;
    this.maxIters = maxIters;
    this.tools = new ToolSet(this.taskRoot, lang);
    this.ticketText = readFileSync(this.ticketPath, "utf8");
    this.meta = parseTicketMeta(this.ticketText);
    this.system = SYSTEM_PROMPT.replace(/\{tools\}/g, toolsBlock())
      .replace(/\{lang\}/g, lang)
      .replace(/\{max_iters\}/g, String(maxIters))
      .replace(/\{task_root\}/g, this.taskRoot);
    this.messages.push({
      role: "user",
      content:
        `TICKET (${path.basename(this.ticketPath)}):\n---\n${this.ticketText}\n---\n` +
        `Fix the ${lang} implementation. File paths are relative to: ${this.taskRoot}`,
    });
  }

  /** One full developer loop. Returns the final answer text. */
  async run(): Promise<string> {
    let finalAnswer = "(no final answer — iteration budget exhausted)";
    while (this.iterations < this.maxIters) {
      const raw = await this.llm.chat(this.system, this.messages);
      this.iterations += 1;
      const parsed = parseResponse(raw);

      if (parsed.kind === "final") {
        rpt.printFinalAnswer(parsed.answer);
        this.trace.push(`[${this.iterations}] FINAL: ${parsed.answer.slice(0, 160)}`);
        return parsed.answer;
      }

      let observation: string;
      let tool: string;
      if (parsed.kind === "action") {
        tool = parsed.tool;
        rpt.printStep(this.iterations, parsed.thought, parsed.tool, JSON.stringify(parsed.args));
        observation = TOOL_NAMES.includes(parsed.tool)
          ? this.tools.execute(parsed.tool, parsed.args)
          : `ERROR: unknown tool '${parsed.tool}'. Available: ${TOOL_NAMES.join(", ")}`;
      } else {
        tool = "(unparsed)";
        rpt.printStep(this.iterations, "(unparsed reply)", "?", "");
        observation =
          "ERROR: could not parse your reply. Respond strictly with " +
          "Thought/Action/Action Input or Final Answer.";
      }

      if (observation.includes("[run_tests]")) this.testObservations.push(observation);

      rpt.printObservation(observation);
      const firstLine = observation.trim().split(/\r?\n/)[0].slice(0, 120);
      this.trace.push(`[${this.iterations}] ${tool} -> ${firstLine}`);

      this.messages.push({ role: "assistant", content: raw });
      this.messages.push({
        role: "user",
        content: "Observation: " + observation.slice(0, MAX_OBSERVATION_CHARS),
      });
    }
    return finalAnswer;
  }

  /** QA pass — the multi-agent pattern: a reviewer inspects the developer's work. */
  async qaReview(finalAnswer: string): Promise<{ verdict: string; text: string }> {
    const patchedFiles: Record<string, { original: string; patched: string }> = {};
    for (const rel of this.tools.filesChanged) {
      const patchedPath = this.tools.resolvePath(rel);
      const backupPath = `${patchedPath}.bak`;
      patchedFiles[rel] = {
        original: fileIfExists(backupPath) ?? "(no .bak — file was not modified)",
        patched: fileIfExists(patchedPath) ?? "",
      };
    }
    const context = {
      ticket: this.ticketText,
      final_answer: finalAnswer,
      patched_files: patchedFiles,
      final_test_run: this.testObservations.at(-1) ?? "(no test run)",
    };

    let verdictText: string;
    if (this.llm instanceof MockLLM) {
      verdictText = await this.llm.qaReview(context);
    } else {
      verdictText = await this.llm.chat(QA_SYSTEM_PROMPT, [
        { role: "user", content: JSON.stringify(context, null, 2) },
      ]);
    }
    rpt.printQa(verdictText);
    const verdict = /\bREJECT\b/.test(verdictText.slice(0, 200)) ? "REJECT" : "APPROVE";
    this.trace.push(`[QA] verdict=${verdict}`);
    return { verdict, text: verdictText };
  }

  async qaRevisionRound(verdictText: string): Promise<string> {
    this.maxIters += QA_REVISION_BUDGET;
    this.messages.push({
      role: "user",
      content:
        "QA AGENT REJECTED your fix:\n" +
        verdictText +
        "\n\nAddress the feedback, re-run the tests and finish with a new Final Answer.",
    });
    console.log("\n[qa] REJECTED — developer agent gets one revision round");
    return this.run();
  }

  buildReport(
    finalAnswer: string,
    provider: string,
    model: string,
    qaVerdict: string,
    durationS: number,
  ): rpt.AgentReport {
    let testsBefore = "not run";
    let testsAfter = "not run";
    let status: "PASS" | "FAIL" = "FAIL";
    if (this.testObservations.length > 0) {
      testsBefore = summarizeTests(this.testObservations[0]);
      testsAfter = summarizeTests(this.testObservations.at(-1)!);
      status = this.testObservations.at(-1)!.includes("status=PASSED") ? "PASS" : "FAIL";
    }
    return {
      ticket_id: this.meta.ticketId,
      difficulty: this.meta.difficulty,
      lang: this.lang,
      provider,
      model,
      iterations: this.iterations,
      files_changed: [...this.tools.filesChanged],
      tests_before: testsBefore,
      tests_after: testsAfter,
      qa_verdict: qaVerdict,
      final_answer: finalAnswer,
      status,
      duration_s: durationS,
    };
  }
}

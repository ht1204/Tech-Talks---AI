/**
 * FixBot CLI (TypeScript port).
 *
 * Usage:
 *   npm run agent -- --ticket ../tasks/01-easy/ticket.md --lang typescript
 *   npm run agent -- --ticket <path> --lang python --provider glm --qa
 *   npm run reset
 */

import { parseArgs } from "node:util";
import path from "node:path";
import { existsSync } from "node:fs";
import {
  PROVIDERS,
  ROOT,
  LLMClient,
  MockLLM,
  loadEnvFile,
  resolveProvider,
  selectLlmInteractively,
} from "./llm.js";
import { ToolSet } from "./tools.js";
import { Agent } from "./agent.js";
import * as rpt from "./report.js";

async function main(): Promise<number> {
  const { values: args } = parseArgs({
    options: {
      ticket: { type: "string" },
      lang: { type: "string", default: "typescript" },
      provider: { type: "string" },
      model: { type: "string" },
      select: { type: "boolean", default: false },
      qa: { type: "boolean", default: false },
      "max-iters": { type: "string", default: "8" },
      reset: { type: "boolean", default: false },
      "reset-dir": { type: "string", default: "tasks" },
    },
  });

  loadEnvFile();

  if (args.reset) {
    const target = path.isAbsolute(args["reset-dir"])
      ? args["reset-dir"]
      : path.join(ROOT, args["reset-dir"]);
    const restored = ToolSet.reset(target);
    console.log(
      `[reset] restored ${restored} file(s) from .bak backups; caches and reports cleaned.`,
    );
    return 0;
  }

  if (!args.ticket) {
    console.error("--ticket is required (or use --reset)");
    return 2;
  }
  const ticketPath = path.resolve(args.ticket);
  if (!existsSync(ticketPath)) {
    console.error(`Ticket not found: ${ticketPath}`);
    return 2;
  }
  if (args.lang !== "python" && args.lang !== "typescript") {
    console.error("--lang must be 'python' or 'typescript'");
    return 2;
  }
  const maxIters = Number.parseInt(args["max-iters"], 10) || 8;

  // Provider selection: --select menu > --provider flag > LLM_PROVIDER env
  // > auto-detect > mock. The menu also opens automatically when no provider
  // is chosen and the terminal is interactive.
  let chosenProvider: string | undefined;
  let chosenModel: string | undefined;
  const wantsMenu =
    args.select ||
    (!args.provider && !process.env.LLM_PROVIDER?.trim() && Boolean(process.stdin.isTTY));
  if (wantsMenu) {
    const selection = await selectLlmInteractively();
    chosenProvider = selection.provider;
    chosenModel = selection.model;
  }
  const provider = chosenProvider ?? resolveProvider(args.provider);

  let llm: MockLLM | LLMClient;
  let model: string;
  if (provider === "mock") {
    llm = new MockLLM(ticketPath, args.lang);
    model = "offline-scripted";
  } else {
    try {
      llm = new LLMClient(provider, args.model ?? chosenModel);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      return 2;
    }
    model = llm.model;
  }

  rpt.banner(
    `FixBot  |  ticket: ${path.basename(ticketPath)}  |  lang: ${args.lang}  |  ` +
      `brain: ${provider}/${model}  |  qa: ${args.qa ? "on" : "off"}`,
  );

  const agent = new Agent(llm, ticketPath, args.lang, maxIters);
  const started = performance.now();
  let finalAnswer: string;
  let qaVerdict = "skipped";
  try {
    finalAnswer = await agent.run();

    if (args.qa) {
      const review = await agent.qaReview(finalAnswer);
      qaVerdict = review.verdict;
      if (review.verdict === "REJECT") {
        finalAnswer = await agent.qaRevisionRound(review.text);
        const second = await agent.qaReview(finalAnswer);
        qaVerdict = second.verdict;
      }
    }
  } catch (error) {
    console.error(`\n\x1b[31m\x1b[1m[error] ${error instanceof Error ? error.message : String(error)}\x1b[0m`);
    console.error(
      "[hint] Check the API key / credit balance for that provider in .env, " +
        "pick another --provider, or run with --provider mock for the offline demo.",
    );
    return 2;
  }

  const durationS = (performance.now() - started) / 1000;
  const report = agent.buildReport(finalAnswer, provider, model, qaVerdict, durationS);
  rpt.printReport(report);
  const reportPath = rpt.writeMarkdownReport(report, agent.trace);
  console.log(`\n[report] saved to ${reportPath}`);

  return report.status === "PASS" ? 0 : 1;
}

main().then((code) => {
  process.exitCode = code;
});

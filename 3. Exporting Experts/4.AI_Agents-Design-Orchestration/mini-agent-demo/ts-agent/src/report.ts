/**
 * Console trace rendering and the final status report (TypeScript port).
 *
 * The colored console output is what makes the demo readable at an expo:
 * every loop iteration prints Thought -> Action -> Observation so the audience
 * can literally watch the agent think.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./llm.js";

const C = {
  RESET: "\x1b[0m",
  BOLD: "\x1b[1m",
  DIM: "\x1b[2m",
  CYAN: "\x1b[36m",
  YELLOW: "\x1b[33m",
  GREEN: "\x1b[32m",
  RED: "\x1b[31m",
  MAGENTA: "\x1b[35m",
} as const;

export interface AgentReport {
  ticket_id: string;
  difficulty: string;
  lang: string;
  provider: string;
  model: string;
  iterations: number;
  files_changed: string[];
  tests_before: string;
  tests_after: string;
  qa_verdict: string;
  final_answer: string;
  status: "PASS" | "FAIL";
  duration_s: number;
}

export function banner(text: string): void {
  const line = "=".repeat(62);
  console.log(`\n${C.BOLD}${line}\n  ${text}\n${line}${C.RESET}`);
}

export function printStep(step: number, thought: string, action: string, actionInput: string): void {
  console.log(`\n${C.BOLD}${C.CYAN}--- iteration ${step} -------------------------------${C.RESET}`);
  console.log(`${C.CYAN}Thought:${C.RESET} ${thought.trim()}`);
  console.log(`${C.YELLOW}Action:${C.RESET} ${action.trim()}`);
  let preview = actionInput.trim().replace(/\r?\n/g, " ");
  if (preview.length > 120) preview = preview.slice(0, 120) + "...";
  console.log(`${C.YELLOW}Action Input:${C.RESET} ${preview}`);
}

export function printObservation(observation: string): void {
  const lines = observation.trim().split(/\r?\n/);
  const shown = lines.slice(0, 14);
  const hidden = lines.length - shown.length;
  let body = shown.join("\n");
  if (hidden > 0) body += `\n... (${hidden} more lines)`;
  console.log(`${C.DIM}Observation: ${body}${C.RESET}`);
}

export function printFinalAnswer(text: string): void {
  console.log(`\n${C.GREEN}Final Answer:${C.RESET} ${text.trim()}`);
}

export function printQa(text: string): void {
  console.log(`\n${C.MAGENTA}${C.BOLD}QA AGENT REVIEW${C.RESET}`);
  console.log(`${C.MAGENTA}${text.trim()}${C.RESET}`);
}

function box(lines: Array<[string, string]>, ok: boolean): string {
  const color = ok ? C.GREEN : C.RED;
  const width = 60;
  const out = [`${color}┌${"─".repeat(width)}┐${C.RESET}`];
  for (const [key, value] of lines) {
    const pair = `  ${key.padEnd(18)}${value}`.padEnd(width);
    out.push(`${color}│${pair}│${C.RESET}`);
  }
  out.push(`${color}└${"─".repeat(width)}┘${C.RESET}`);
  return out.join("\n");
}

export function printReport(report: AgentReport): void {
  const ok = report.status === "PASS";
  const lines: Array<[string, string]> = [
    ["Ticket", report.ticket_id],
    ["Difficulty", report.difficulty],
    ["Language", report.lang],
    ["Provider", `${report.provider} (${report.model})`],
    ["Iterations", String(report.iterations)],
    ["Files changed", report.files_changed.join(", ") || "(none)"],
    ["Tests before", report.tests_before],
    ["Tests after", report.tests_after],
    ["QA verdict", report.qa_verdict],
    ["Duration", `${report.duration_s.toFixed(1)}s`],
    ["Status", ok ? "PASS - bug fixed, suite green" : "FAIL - suite still red"],
  ];
  console.log("\n" + box(lines, ok));
}

/** Persist the run: this file is the agent's long-term memory. */
export function writeMarkdownReport(report: AgentReport, trace: string[]): string {
  const reportsDir = path.join(ROOT, "reports");
  mkdirSync(reportsDir, { recursive: true });
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const safeTicket = report.ticket_id.replace(/[^A-Za-z0-9-]/g, "");
  const filePath = path.join(
    reportsDir,
    `${safeTicket}-${report.lang}-${report.provider}-${stamp}.md`,
  );

  const rows = [
    ["Ticket", report.ticket_id],
    ["Difficulty", report.difficulty],
    ["Language", report.lang],
    ["Provider", `${report.provider} (${report.model})`],
    ["Iterations", String(report.iterations)],
    ["Files changed", report.files_changed.join(", ") || "(none)"],
    ["Tests before", report.tests_before],
    ["Tests after", report.tests_after],
    ["QA verdict", report.qa_verdict],
    ["Duration", `${report.duration_s.toFixed(1)}s`],
    ["Result", report.status],
  ]
    .map(([k, v]) => `| ${k} | ${v} |`)
    .join("\n");

  writeFileSync(
    filePath,
    `# Agent run report — ${report.ticket_id} (${report.lang})\n\n` +
      `**Result: ${report.status}**\n\n` +
      `| Field | Value |\n|---|---|\n${rows}\n\n` +
      `## Execution trace\n\n\`\`\`\n${trace.join("\n")}\n\`\`\`\n`,
    "utf8",
  );
  return filePath;
}

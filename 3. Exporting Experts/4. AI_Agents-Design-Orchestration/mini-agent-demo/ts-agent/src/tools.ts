/**
 * The agent's tools â€” the equivalent of "Skills" in this mini framework.
 *
 * In a production system these capabilities would be exposed through MCP
 * (Model Context Protocol) servers. Here they are plain functions with a
 * path sandbox: every file operation is restricted to the task folder that
 * contains the ticket, so the agent can never wander outside its assignment.
 */

import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { ROOT } from "./llm.js";

/** ts-agent root (this file is compiled to ts-agent/dist/tools.js). */
export const TS_AGENT_ROOT = path.resolve(import.meta.dirname, "..");

const SKIP_DIRS = new Set(["__pycache__", ".pytest_cache", "node_modules", ".git"]);
const MAX_TREE_ENTRIES = 200;
const MAX_FILE_CHARS = 6000;
const MAX_TEST_OUTPUT_CHARS = 3500;
const TEST_TIMEOUT_MS = 180_000;

export interface ToolSpec {
  name: string;
  description: string;
  params: Record<string, string>;
}

export const TOOLS: ToolSpec[] = [
  {
    name: "list_files",
    description: "List the file tree of the task folder (relative paths).",
    params: { path: "optional relative dir, default '.'" },
  },
  {
    name: "read_file",
    description: "Read the full content of one file inside the task folder.",
    params: { path: "relative path, e.g. typescript/src/retry.ts" },
  },
  {
    name: "search_code",
    description: "Search the task folder for a substring; returns file:line matches.",
    params: { pattern: "text to search for" },
  },
  {
    name: "apply_fix",
    description:
      "Overwrite one file with the fixed content. The original file is backed up to <file>.bak on the first change so the demo can be reset.",
    params: { path: "relative path", content: "full new file content" },
  },
  {
    name: "run_tests",
    description:
      "Run the unit test suite for the language selected with --lang (node --test for TypeScript, pytest for Python).",
    params: {},
  },
];

export const TOOL_NAMES = TOOLS.map((tool) => tool.name);

export function toolsBlock(): string {
  return TOOLS.map((tool) => {
    const params = Object.entries(tool.params)
      .map(([name, hint]) => `${name}: ${hint}`)
      .join(", ");
    return `- ${tool.name}(${params}): ${tool.description}`;
  }).join("\n");
}

function walkFiles(dir: string, out: string[]): void {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
}

let cachedPython: string | null = null;

/**
 * Find a Python interpreter that has pytest (env PYTHON > python > python3 > py -3).
 * Runs through the shell because pyenv/venv "python" entries are often .bat
 * shims that Node cannot spawn directly.
 */
function pythonCommand(): string {
  if (cachedPython) return cachedPython;
  const candidates = [process.env.PYTHON, "python", "python3", "py -3"].filter(
    (value): value is string => Boolean(value),
  );
  for (const candidate of candidates) {
    const probe = spawnSync(`${candidate} -m pytest --version`, {
      encoding: "utf8",
      timeout: 20_000,
      shell: true,
    });
    if (probe.status === 0) {
      cachedPython = candidate;
      return candidate;
    }
  }
  cachedPython = "python";
  return "python";
}

export class ToolSet {
  readonly taskRoot: string;
  readonly lang: string;
  filesChanged: string[] = [];

  constructor(taskRoot: string, lang: string) {
    this.taskRoot = path.resolve(taskRoot);
    this.lang = lang;
  }

  // -- sandbox ------------------------------------------------------------

  /** Resolve a task-relative path and enforce the sandbox. */
  resolvePath(relPath: string): string {
    const target = path.isAbsolute(relPath)
      ? relPath
      : path.join(this.taskRoot, relPath);
    const resolved = path.resolve(target);
    if (resolved !== this.taskRoot && !resolved.startsWith(this.taskRoot + path.sep)) {
      throw new Error(`Path escapes the task sandbox: ${relPath}`);
    }
    return resolved;
  }

  // -- tools ----------------------------------------------------------------

  execute(name: string, args: Record<string, unknown>): string {
    try {
      switch (name) {
        case "list_files":
          return this.listFiles(String(args.path ?? "."));
        case "read_file":
          return this.readFile(String(args.path ?? ""));
        case "search_code":
          return this.searchCode(String(args.pattern ?? ""));
        case "apply_fix":
          return this.applyFix(String(args.path ?? ""), String(args.content ?? ""));
        case "run_tests":
          return this.runTests();
        default:
          return `ERROR: unknown tool '${name}'. Available tools: ${TOOL_NAMES.join(", ")}`;
      }
    } catch (error) {
      return `ERROR: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  listFiles(relPath = "."): string {
    const base = this.resolvePath(relPath);
    if (!existsSync(base)) return `ERROR: no such directory: ${relPath}`;
    const files: string[] = [];
    walkFiles(base, files);
    files.sort();
    let lines = files.map((file) =>
      path.relative(this.taskRoot, file).split(path.sep).join("/"),
    );
    if (lines.length > MAX_TREE_ENTRIES) {
      lines = lines.slice(0, MAX_TREE_ENTRIES).concat(["... (truncated)"]);
    }
    return lines.join("\n") || "(empty folder)";
  }

  readFile(relPath: string): string {
    const target = this.resolvePath(relPath);
    if (!existsSync(target)) return `ERROR: no such file: ${relPath}`;
    let content = readFileSync(target, "utf8");
    if (content.length > MAX_FILE_CHARS) {
      content = content.slice(0, MAX_FILE_CHARS) + "\n... (truncated)";
    }
    return content;
  }

  searchCode(pattern: string): string {
    const needle = pattern.toLowerCase();
    const files: string[] = [];
    walkFiles(this.taskRoot, files);
    files.sort();
    const matches: string[] = [];
    for (const file of files) {
      if (/\.(bak|md|ini)$/.test(file)) continue;
      let lines: string[];
      try {
        lines = readFileSync(file, "utf8").split(/\r?\n/);
      } catch {
        continue;
      }
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(needle)) {
          const rel = path.relative(this.taskRoot, file).split(path.sep).join("/");
          matches.push(`${rel}:${index + 1}: ${line.trim()}`);
        }
      });
      if (matches.length >= 60) break;
    }
    return matches.slice(0, 60).join("\n") || `no matches for '${pattern}'`;
  }

  applyFix(relPath: string, content: string): string {
    const target = this.resolvePath(relPath);
    if (!existsSync(target)) return `ERROR: no such file: ${relPath}`;
    const backup = `${target}.bak`;
    if (!existsSync(backup)) copyFileSync(target, backup);
    writeFileSync(target, content, "utf8");
    const rel = path.relative(this.taskRoot, target).split(path.sep).join("/");
    if (!this.filesChanged.includes(rel)) this.filesChanged.push(rel);
    return `OK: wrote ${content.split(/\r?\n/).length} lines to ${rel} (original backed up to ${path.basename(rel)}.bak)`;
  }

  runTests(): string {
    let cwd: string;
    let cmd: string[];
    let label: string;
    let shell = false;
    if (this.lang === "typescript") {
      cwd = TS_AGENT_ROOT;
      const testDir = path.join(this.taskRoot, "typescript", "tests");
      if (!existsSync(testDir)) return "ERROR: missing TypeScript tests folder.";
      const testFiles = readdirSync(testDir)
        .filter((file) => file.endsWith(".test.ts"))
        .sort()
        .map((file) => path.join(testDir, file));
      if (testFiles.length === 0) return "ERROR: no TypeScript test files found in this task.";
      cmd = [process.execPath, "--import", "tsx", "--test", ...testFiles];
      label = "node --test";
    } else if (this.lang === "python") {
      cwd = path.join(this.taskRoot, "python");
      cmd = [`${pythonCommand()} -m pytest tests -q --no-header`];
      label = "pytest";
      shell = true;
    } else {
      return `ERROR: unsupported language '${this.lang}'`;
    }
    if (!existsSync(cwd)) return `ERROR: missing folder ${cwd}`;

    const result = shell
      ? spawnSync(cmd[0], { cwd, encoding: "utf8", timeout: TEST_TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024, shell: true })
      : spawnSync(cmd[0], cmd.slice(1), { cwd, encoding: "utf8", timeout: TEST_TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024 });
    if (result.error) {
      return `ERROR: could not run ${label}: ${result.error.message}`;
    }
    let output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    if (output.length > MAX_TEST_OUTPUT_CHARS) {
      // Keep head and tail: the summary counts (pytest / TAP) live at the end.
      const head = output.slice(0, 1200);
      const tail = output.slice(MAX_TEST_OUTPUT_CHARS - 2200);
      output = `${head}\n... (truncated) ...\n${tail}`;
    }
    const status = result.status === 0 ? "PASSED" : "FAILED";
    return `${output || "(no output)"}\n\n[run_tests] runner=${label} exit=${result.status} status=${status}`;
  }

  // -- reset -----------------------------------------------------------------

  static reset(tasksRoot: string): number {
    const root = path.resolve(tasksRoot);
    const files: string[] = [];
    walkFiles(root, files);
    let restored = 0;
    for (const file of files.filter((file) => file.endsWith(".bak"))) {
      copyFileSync(file, file.slice(0, -4));
      rmSync(file);
      restored += 1;
    }
    removeDirByName(root, "__pycache__");
    removeDirByName(root, ".pytest_cache");
    rmSync(path.join(ROOT, "reports"), { recursive: true, force: true });
    return restored;
  }
}

function removeDirByName(root: string, name: string): void {
  let entries;
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === name) {
        rmSync(full, { recursive: true, force: true });
      } else {
        removeDirByName(full, name);
      }
    }
  }
}

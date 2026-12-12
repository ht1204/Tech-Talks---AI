"""The agent's tools — the equivalent of "Skills" in this mini framework.

In a production system these capabilities would be exposed through MCP
(Model Context Protocol) servers. Here they are plain functions with a
path sandbox: every file operation is restricted to the task folder that
contains the ticket, so the agent can never wander outside its assignment.
"""

from __future__ import annotations

import glob
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TS_AGENT_ROOT = ROOT / "ts-agent"

SKIP_DIRS = {"__pycache__", ".pytest_cache", "node_modules", ".git"}
MAX_TREE_ENTRIES = 200
MAX_FILE_CHARS = 6000
MAX_TEST_OUTPUT_CHARS = 3500
TEST_TIMEOUT = 180

TOOLS = [
    {
        "name": "list_files",
        "description": "List the file tree of the task folder (relative paths).",
        "params": {"path": "optional relative dir, default '.'"},
    },
    {
        "name": "read_file",
        "description": "Read the full content of one file inside the task folder.",
        "params": {"path": "relative path, e.g. python/src/scheduler.py"},
    },
    {
        "name": "search_code",
        "description": "Search the task folder for a substring; returns file:line matches.",
        "params": {"pattern": "text to search for"},
    },
    {
        "name": "apply_fix",
        "description": (
            "Overwrite one file with the fixed content. The original file is "
            "backed up to <file>.bak on the first change so the demo can be reset."
        ),
        "params": {"path": "relative path", "content": "full new file content"},
    },
    {
        "name": "run_tests",
        "description": (
            "Run the unit test suite for the language selected with --lang "
            "(pytest for Python, node --test for TypeScript)."
        ),
        "params": {},
    },
]

TOOL_NAMES = [tool["name"] for tool in TOOLS]


class ToolSet:
    def __init__(self, task_root: Path, lang: str):
        self.task_root = Path(task_root).resolve()
        self.lang = lang
        self.files_changed: list[str] = []

    # -- sandbox ----------------------------------------------------------

    def _resolve(self, rel_path: str) -> Path:
        target = Path(rel_path)
        if not target.is_absolute():
            target = self.task_root / target
        target = target.resolve()
        if self.task_root not in target.parents and target != self.task_root:
            raise PermissionError(f"Path escapes the task sandbox: {rel_path}")
        return target

    # -- tools -------------------------------------------------------------

    def execute(self, name: str, args: dict) -> str:
        handlers = {
            "list_files": self.list_files,
            "read_file": self.read_file,
            "search_code": self.search_code,
            "apply_fix": self.apply_fix,
            "run_tests": self.run_tests,
        }
        if name not in handlers:
            return (
                f"ERROR: unknown tool '{name}'. Available tools: {', '.join(TOOL_NAMES)}"
            )
        try:
            return handlers[name](**args) if args else handlers[name]()
        except PermissionError as exc:
            return f"ERROR: {exc}"
        except TypeError as exc:
            return f"ERROR: bad arguments for {name}: {exc}"
        except (OSError, ValueError) as exc:
            return f"ERROR: {exc}"

    def list_files(self, path: str = ".") -> str:
        base = self._resolve(path)
        if not base.exists():
            return f"ERROR: no such directory: {path}"
        lines = []
        for current, dirs, files in base.walk():
            dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
            for file_name in sorted(files):
                rel = (Path(current) / file_name).relative_to(self.task_root)
                lines.append(rel.as_posix())
        if len(lines) > MAX_TREE_ENTRIES:
            lines = lines[:MAX_TREE_ENTRIES] + ["... (truncated)"]
        return "\n".join(lines) or "(empty folder)"

    def read_file(self, path: str) -> str:
        target = self._resolve(path)
        if not target.is_file():
            return f"ERROR: no such file: {path}"
        content = target.read_text(encoding="utf-8")
        if len(content) > MAX_FILE_CHARS:
            content = content[:MAX_FILE_CHARS] + "\n... (truncated)"
        return content

    def search_code(self, pattern: str) -> str:
        needle = pattern.lower()
        matches = []
        for current, dirs, files in self.task_root.walk():
            dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
            for file_name in sorted(files):
                if file_name.endswith((".bak", ".md", ".ini")):
                    continue
                file_path = Path(current) / file_name
                try:
                    text_lines = file_path.read_text(encoding="utf-8").splitlines()
                except (OSError, UnicodeDecodeError):
                    continue
                for line_no, line in enumerate(text_lines, start=1):
                    if needle in line.lower():
                        rel = file_path.relative_to(self.task_root).as_posix()
                        matches.append(f"{rel}:{line_no}: {line.strip()}")
                        if len(matches) >= 60:
                            return "\n".join(matches) + "\n... (truncated)"
        return "\n".join(matches) or f"no matches for '{pattern}'"

    def apply_fix(self, path: str, content: str) -> str:
        target = self._resolve(path)
        if not target.is_file():
            return f"ERROR: no such file: {path}"
        backup = target.with_suffix(target.suffix + ".bak")
        if not backup.exists():
            shutil.copy2(target, backup)
        target.write_text(content, encoding="utf-8", newline="\n")
        rel = target.relative_to(self.task_root).as_posix()
        if rel not in self.files_changed:
            self.files_changed.append(rel)
        return (
            f"OK: wrote {len(content.splitlines())} lines to {rel} "
            f"(original backed up to {Path(rel).name}.bak)"
        )

    def run_tests(self) -> str:
        if self.lang == "python":
            cwd = self.task_root / "python"
            cmd = [sys.executable, "-m", "pytest", "tests", "-q", "--no-header"]
            label = "pytest"
        elif self.lang == "typescript":
            cwd = TS_AGENT_ROOT
            test_files = sorted(glob.glob(str(self.task_root / "typescript" / "tests" / "*.test.ts")))
            if not test_files:
                return "ERROR: no TypeScript test files found in this task."
            node = shutil.which("node") or "node"
            cmd = [node, "--import", "tsx", "--test", *test_files]
            label = "node --test"
        else:
            return f"ERROR: unsupported language '{self.lang}'"

        if not cwd.exists():
            return f"ERROR: missing folder {cwd}"

        completed = subprocess.run(
            cmd,
            cwd=str(cwd),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=TEST_TIMEOUT,
        )
        output = (completed.stdout or "") + (completed.stderr or "")
        output = output.strip()
        if len(output) > MAX_TEST_OUTPUT_CHARS:
            # Keep head and tail: the summary counts (pytest / TAP) live at the end.
            head = output[:1200]
            tail = output[MAX_TEST_OUTPUT_CHARS - 2200:]
            output = f"{head}\n... (truncated) ...\n{tail}"
        status = "PASSED" if completed.returncode == 0 else "FAILED"
        tail = f"\n\n[run_tests] runner={label} exit={completed.returncode} status={status}"
        return (output or "(no output)") + tail

    # -- reset -------------------------------------------------------------

    @staticmethod
    def reset(tasks_root: Path) -> int:
        """Restore every *.bak backup and clean generated artifacts."""
        tasks_root = Path(tasks_root).resolve()
        restored = 0
        for backup in tasks_root.rglob("*.bak"):
            original = backup.with_suffix("")
            shutil.copy2(backup, original)
            backup.unlink()
            restored += 1
        for cache in tasks_root.rglob("__pycache__"):
            shutil.rmtree(cache, ignore_errors=True)
        for cache in tasks_root.rglob(".pytest_cache"):
            shutil.rmtree(cache, ignore_errors=True)
        reports = ROOT / "reports"
        if reports.is_dir():
            shutil.rmtree(reports)
        return restored


def tools_block() -> str:
    """Render the tool catalog for the system prompt."""
    blocks = []
    for tool in TOOLS:
        params = ", ".join(f'{name}: {hint}' for name, hint in tool["params"].items())
        blocks.append(f"- {tool['name']}({params}): {tool['description']}")
    return "\n".join(blocks)

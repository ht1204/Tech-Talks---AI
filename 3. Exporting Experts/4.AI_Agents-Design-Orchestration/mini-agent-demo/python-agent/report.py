"""Console trace rendering and the final status report.

The colored console output is what makes the demo readable at an expo:
every loop iteration prints Thought -> Action -> Observation so the audience
can literally watch the agent think.
"""

from __future__ import annotations

import re
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPORTS_DIR = ROOT / "reports"


class C:
    """Minimal ANSI palette (dim-safe on terminals without color)."""
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    CYAN = "\033[36m"
    YELLOW = "\033[33m"
    GREEN = "\033[32m"
    RED = "\033[31m"
    MAGENTA = "\033[35m"


def enable_color() -> None:
    """Make the Windows console safe for ANSI colors and unicode boxes."""
    import sys

    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, OSError):
        pass
    if name_nt():
        import os

        os.system("")  # enables ANSI escape processing on Windows terminals


def name_nt() -> bool:
    import os

    return os.name == "nt"


def banner(text: str, color: str = C.BOLD) -> None:
    line = "=" * 62
    print(f"\n{color}{line}\n  {text}\n{line}{C.RESET}")


def print_step(step: int, thought: str, action: str, action_input: str) -> None:
    print(f"\n{C.BOLD}{C.CYAN}--- iteration {step} -------------------------------{C.RESET}")
    print(f"{C.CYAN}Thought:{C.RESET} {thought.strip()}")
    print(f"{C.YELLOW}Action:{C.RESET} {action.strip()}")
    preview = action_input.strip().replace("\n", " ")
    if len(preview) > 120:
        preview = preview[:120] + "..."
    print(f"{C.YELLOW}Action Input:{C.RESET} {preview}")


def print_observation(observation: str) -> None:
    lines = observation.strip().splitlines()
    shown = lines[:14]
    hidden = len(lines) - len(shown)
    body = "\n".join(shown)
    if hidden > 0:
        body += f"\n... ({hidden} more lines)"
    print(f"{C.DIM}Observation: {body}{C.RESET}")


def print_final_answer(text: str) -> None:
    print(f"\n{C.GREEN}Final Answer:{C.RESET} {text.strip()}")


def print_qa(text: str) -> None:
    print(f"\n{C.MAGENTA}{C.BOLD}QA AGENT REVIEW{C.RESET}")
    print(f"{C.MAGENTA}{text.strip()}{C.RESET}")


def _box(lines: list[tuple[str, str]], ok: bool) -> str:
    color = C.GREEN if ok else C.RED
    width = 60
    out = [f"{color}{'┌' + '─' * width + '┐'}{C.RESET}"]
    for key, value in lines:
        pair = f"  {key:<18}{value}".ljust(width)
        out.append(f"{color}│{pair}│{C.RESET}")
    out.append(f"{color}{'└' + '─' * width + '┘'}{C.RESET}")
    return "\n".join(out)


def print_report(report: dict) -> None:
    ok = report["status"] == "PASS"
    lines = [
        ("Ticket", report["ticket_id"]),
        ("Difficulty", report["difficulty"]),
        ("Language", report["lang"]),
        ("Provider", f"{report['provider']} ({report['model']})"),
        ("Iterations", str(report["iterations"])),
        ("Files changed", ", ".join(report["files_changed"]) or "(none)"),
        ("Tests before", report["tests_before"]),
        ("Tests after", report["tests_after"]),
        ("QA verdict", report["qa_verdict"]),
        ("Duration", f"{report['duration_s']:.1f}s"),
        ("Status", "PASS - bug fixed, suite green" if ok else "FAIL - suite still red"),
    ]
    print("\n" + _box(lines, ok))


def write_markdown_report(report: dict, trace: list[str]) -> Path:
    """Persist the run: this file is the agent's long-term memory."""
    REPORTS_DIR.mkdir(exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    safe_ticket = re.sub(r"[^A-Za-z0-9-]", "", report["ticket_id"])
    path = REPORTS_DIR / f"{safe_ticket}-{report['lang']}-{report['provider']}-{stamp}.md"

    icon = "PASS" if report["status"] == "PASS" else "FAIL"
    rows = "\n".join(f"| {k} | {v} |" for k, v in [
        ("Ticket", report["ticket_id"]),
        ("Difficulty", report["difficulty"]),
        ("Language", report["lang"]),
        ("Provider", f"{report['provider']} ({report['model']})"),
        ("Iterations", report["iterations"]),
        ("Files changed", ", ".join(report["files_changed"]) or "(none)"),
        ("Tests before", report["tests_before"]),
        ("Tests after", report["tests_after"]),
        ("QA verdict", report["qa_verdict"]),
        ("Duration", f"{report['duration_s']:.1f}s"),
        ("Result", icon),
    ])
    trace_text = "\n".join(trace)
    path.write_text(
        f"# Agent run report — {report['ticket_id']} ({report['lang']})\n\n"
        f"**Result: {icon}**\n\n"
        f"| Field | Value |\n|---|---|\n{rows}\n\n"
        f"## Execution trace\n\n```\n{trace_text}\n```\n",
        encoding="utf-8",
    )
    return path

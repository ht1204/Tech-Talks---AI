"""FixBot — a mini autonomous agent for the workshop demo.

The heart of this file is the ReAct loop:

    Thought  ->  Action  ->  Observation  ->  Thought  ->  ...  ->  Final Answer

A linear workflow would run a fixed script (read -> patch -> test) exactly once.
An agent decides *what to do next* after every observation, which is why it can
recover from a bad first fix: the failing test becomes feedback for the next
thought. That is the difference the demo is built to show.

Usage:
    python agent.py --ticket ../tasks/01-easy/ticket.md --lang python
    python agent.py --ticket <path> --lang typescript --provider glm --qa
    python agent.py --reset
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import report as rpt
from llm import (
    PROVIDERS,
    LLMClient,
    MockLLM,
    load_env_file,
    resolve_provider,
    select_llm_interactively,
)
from tools import TOOL_NAMES, ToolSet, tools_block

MAX_OBSERVATION_CHARS = 4000
QA_REVISION_BUDGET = 2


# ---------------------------------------------------------------- parsing

def parse_response(raw: str):
    """Split one LLM reply into (final, answer) or (action, thought, tool, args).

    Returns ("final", text) / ("action", thought, name, args_dict) /
    ("unparsed", raw). Tolerates code fences around the JSON.
    """
    text = raw.strip()
    text = re.sub(r"```(?:json)?|```", "", text).strip()

    final = re.search(r"Final Answer:\s*(.+)", text, re.DOTALL)
    if final:
        return ("final", final.group(1).strip())

    action = re.search(r"Action:\s*([A-Za-z_]+)", text)
    thought = re.search(r"Thought:\s*(.+?)(?=\nAction:|\Z)", text, re.DOTALL)
    if action:
        tool = action.group(1)
        args: dict = {}
        arg_block = re.search(r"Action Input:\s*(.+)\Z", text, re.DOTALL)
        if arg_block:
            args = _safe_json(arg_block.group(1).strip())
        payload = ((thought.group(1).strip() if thought else ""), tool, args)
        return ("action", payload)
    return ("unparsed", text)


def _safe_json(block: str) -> dict:
    try:
        value = json.loads(block)
        return value if isinstance(value, dict) else {"_raw": block}
    except json.JSONDecodeError:
        try:
            value, _ = json.JSONDecoder().raw_decode(block)
            return value if isinstance(value, dict) else {"_raw": block}
        except (json.JSONDecodeError, ValueError):
            return {"_raw": block}


def summarize_tests(observation: str) -> str:
    """Human-friendly one-liner parsed from a run_tests observation."""
    status = re.search(r"status=(\w+)", observation)
    label = status.group(1) if status else "UNKNOWN"
    parts = []
    match = re.search(r"(\d+)\s+passed", observation) or re.search(r"pass\s+(\d+)", observation)
    if match:
        parts.append(f"{match.group(1)} passed")
    match = re.search(r"(\d+)\s+failed", observation) or re.search(r"fail\s+(\d+)", observation)
    if match:
        parts.append(f"{match.group(1)} failed")
    return f"{label} ({', '.join(parts)})" if parts else label


def parse_ticket_meta(ticket_text: str) -> dict:
    first = ticket_text.strip().splitlines()[0] if ticket_text.strip() else "UNKNOWN"
    ticket_id = re.sub(r"^#\s*", "", first).split()[0] if first else "UNKNOWN"
    difficulty = re.search(r"\*\*Difficulty:\*\*\s*(\w+)", ticket_text)
    return {
        "ticket_id": ticket_id,
        "difficulty": difficulty.group(1) if difficulty else "unknown",
    }


# ---------------------------------------------------------------- prompts

SYSTEM_PROMPT = """You are FixBot, an autonomous software-engineering agent.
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

The language under fix for this run is: {lang}"""

QA_SYSTEM_PROMPT = """You are the QA agent reviewing the work of a developer agent.
You receive: the ticket, the original code, the patched code and the final
test run. Assess whether the acceptance criteria are met and whether the
change is safe and minimal.

Reply on the first line with exactly APPROVE or REJECT, followed by a short
justification (2-4 sentences). Reject only when acceptance criteria are
unmet, tests are failing, or the change is risky/unjustified."""


# ---------------------------------------------------------------- agent

class Agent:
    def __init__(self, llm, ticket_path: Path, lang: str, max_iters: int):
        self.llm = llm
        self.ticket_path = Path(ticket_path).resolve()
        self.task_root = self.ticket_path.parent
        self.lang = lang
        self.max_iters = max_iters
        self.tools = ToolSet(self.task_root, lang)
        self.ticket_text = self.ticket_path.read_text(encoding="utf-8")
        self.meta = parse_ticket_meta(self.ticket_text)
        self.system = SYSTEM_PROMPT.format(
            lang=lang,
            tools=tools_block(),
            task_root=self.task_root,
            max_iters=max_iters,
        )
        self.messages: list[dict] = [{
            "role": "user",
            "content": (
                f"TICKET ({self.ticket_path.name}):\n---\n{self.ticket_text}\n---\n"
                f"Fix the {lang} implementation. "
                f"File paths are relative to: {self.task_root}"
            ),
        }]
        self.trace: list[str] = []
        self.iterations = 0
        self.test_observations: list[str] = []

    # -- one full developer loop -------------------------------------------

    def run(self) -> str:
        final_answer = "(no final answer — iteration budget exhausted)"
        while self.iterations < self.max_iters:
            raw = self.llm.chat(self.system, self.messages)
            self.iterations += 1
            kind, payload = parse_response(raw)[:2]

            if kind == "final":
                rpt.print_final_answer(payload)
                self.trace.append(f"[{self.iterations}] FINAL: {payload[:160]}")
                final_answer = payload
                break

            if kind == "action":
                thought, tool, args = payload
                rpt.print_step(self.iterations, thought, tool, json.dumps(args))
                observation = self.tools.execute(tool, args) if tool in TOOL_NAMES else (
                    f"ERROR: unknown tool '{tool}'. Available: {', '.join(TOOL_NAMES)}"
                )
            else:
                tool = "(unparsed)"
                rpt.print_step(self.iterations, "(unparsed reply)", "?", "")
                observation = (
                    "ERROR: could not parse your reply. Respond strictly with "
                    "Thought/Action/Action Input or Final Answer."
                )

            if "[run_tests]" in observation:
                self.test_observations.append(observation)

            rpt.print_observation(observation)
            first_line = observation.strip().splitlines()[0][:120]
            self.trace.append(f"[{self.iterations}] {tool} -> {first_line}")

            self.messages.append({"role": "assistant", "content": raw})
            self.messages.append({
                "role": "user",
                "content": "Observation: " + observation[:MAX_OBSERVATION_CHARS],
            })
        return final_answer

    # -- QA pass (multi-agent pattern) ---------------------------------------

    def qa_review(self, final_answer: str) -> tuple[str, str]:
        context = {
            "ticket": self.ticket_text,
            "final_answer": final_answer,
            "patched_files": {},
        }
        for rel in self.tools.files_changed:
            patched_path = self.tools._resolve(rel)
            patched = patched_path.read_text(encoding="utf-8")
            backup_path = patched_path.with_suffix(patched_path.suffix + ".bak")
            original = (
                backup_path.read_text(encoding="utf-8") if backup_path.exists()
                else "(no .bak — file was not modified)"
            )
            context["patched_files"][rel] = {"original": original, "patched": patched}
        context["final_test_run"] = self.test_observations[-1] if self.test_observations else "(no test run)"

        if isinstance(self.llm, MockLLM):
            verdict_text = self.llm.qa_review(context)
        else:
            qa_prompt = json.dumps(context, indent=2)
            verdict_text = self.llm.chat(
                QA_SYSTEM_PROMPT, [{"role": "user", "content": qa_prompt}]
            )
        rpt.print_qa(verdict_text)
        verdict = "REJECT" if re.search(r"\bREJECT\b", verdict_text[:200]) else "APPROVE"
        self.trace.append(f"[QA] verdict={verdict}")
        return verdict, verdict_text

    def qa_revision_round(self, verdict_text: str) -> str:
        self.max_iters += QA_REVISION_BUDGET
        self.messages.append({
            "role": "user",
            "content": (
                "QA AGENT REJECTED your fix:\n"
                f"{verdict_text}\n\n"
                "Address the feedback, re-run the tests and finish with a new "
                "Final Answer."
            ),
        })
        print("\n[qa] REJECTED — developer agent gets one revision round")
        return self.run()

    # -- status report --------------------------------------------------------

    def build_report(self, final_answer: str, provider: str, model: str,
                     qa_verdict: str, duration_s: float) -> dict:
        if self.test_observations:
            tests_before = summarize_tests(self.test_observations[0])
            tests_after = summarize_tests(self.test_observations[-1])
            status = "PASS" if "status=PASSED" in self.test_observations[-1] else "FAIL"
        else:
            tests_before = tests_after = "not run"
            status = "FAIL"
        return {
            **self.meta,
            "lang": self.lang,
            "provider": provider,
            "model": model,
            "iterations": self.iterations,
            "files_changed": self.tools.files_changed,
            "tests_before": tests_before,
            "tests_after": tests_after,
            "qa_verdict": qa_verdict,
            "final_answer": final_answer,
            "status": status,
            "duration_s": duration_s,
        }


# ---------------------------------------------------------------- cli

def main() -> int:
    parser = argparse.ArgumentParser(description="FixBot — mini autonomous agent")
    parser.add_argument("--ticket", help="path to the ticket .md file to work on")
    parser.add_argument("--lang", choices=["python", "typescript"], default="python")
    parser.add_argument("--provider", choices=[*PROVIDERS, "mock"], help="LLM brain (default: auto-detect keys, else mock)")
    parser.add_argument("--model", help="override the provider's default model")
    parser.add_argument("--select", action="store_true",
                        help="interactive provider/model menu (great live: let the audience pick the brain)")
    parser.add_argument("--qa", action="store_true", help="enable the QA reviewer agent (multi-agent pattern)")
    parser.add_argument("--max-iters", type=int, default=8, help="loop safety cap (default 8)")
    parser.add_argument("--reset", nargs="?", const="tasks", metavar="DIR",
                        help="restore all .bak files under DIR (default: tasks) and exit")
    args = parser.parse_args()

    load_env_file()
    rpt.enable_color()

    root = Path(__file__).resolve().parent.parent
    if args.reset is not None:
        target = Path(args.reset)
        if not target.is_absolute():
            target = root / target
        restored = ToolSet.reset(target)
        print(f"[reset] restored {restored} file(s) from .bak backups; caches and reports cleaned.")
        return 0

    if not args.ticket:
        parser.error("--ticket is required (or use --reset)")

    ticket_path = Path(args.ticket)
    if not ticket_path.is_file():
        raise SystemExit(f"Ticket not found: {ticket_path}")

    # Provider selection: --select menu > --provider flag > LLM_PROVIDER env
    # > auto-detect > mock. The menu also opens automatically when no provider
    # is chosen and the terminal is interactive.
    chosen_provider: str | None = None
    chosen_model: str | None = None
    wants_menu = args.select or (
        not args.provider
        and not os.environ.get("LLM_PROVIDER", "").strip()
        and sys.stdin.isatty()
    )
    if wants_menu:
        chosen_provider, chosen_model = select_llm_interactively()
    provider = chosen_provider or resolve_provider(args.provider)

    if provider == "mock":
        llm = MockLLM(ticket_path, args.lang)
        model = "offline-scripted"
    else:
        llm = LLMClient(provider, model=args.model or chosen_model)
        model = llm.model

    rpt.banner(
        f"FixBot  |  ticket: {ticket_path.name}  |  lang: {args.lang}  |  "
        f"brain: {provider}/{model}  |  qa: {'on' if args.qa else 'off'}"
    )

    agent = Agent(llm, ticket_path, args.lang, args.max_iters)
    started = time.perf_counter()
    try:
        final_answer = agent.run()

        qa_verdict = "skipped"
        if args.qa:
            verdict, verdict_text = agent.qa_review(final_answer)
            qa_verdict = verdict
            if verdict == "REJECT":
                final_answer = agent.qa_revision_round(verdict_text)
                verdict, verdict_text = agent.qa_review(final_answer)
                qa_verdict = verdict
    except RuntimeError as exc:
        print(f"\n{rpt.C.RED}{rpt.C.BOLD}[error] {exc}{rpt.C.RESET}")
        print(
            "[hint] Check the API key / credit balance for that provider in .env, "
            "pick another --provider, or run with --provider mock for the "
            "offline demo."
        )
        return 2

    duration = time.perf_counter() - started
    report_data = agent.build_report(final_answer, provider, model, qa_verdict, duration)
    rpt.print_report(report_data)
    path = rpt.write_markdown_report(report_data, agent.trace)
    print(f"\n[report] saved to {path}")

    return 0 if report_data["status"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())

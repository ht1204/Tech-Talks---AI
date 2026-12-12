# FixBot — From Linear Workflows to Autonomous Agents

A hands-on workshop demo: a mini software-engineering agent that receives a bug
ticket, inspects the code, proposes a fix, runs the unit tests, corrects itself
in a loop and delivers a status report.

**Concept axis:** Agents.
**Objective:** make the leap from linear AI executions to autonomous systems
that can plan, execute tools (the Skills/MCP idea), observe results and
self-correct in a loop.

The same agent is implemented **twice** — in Python and in TypeScript — so you
can read the pattern in the language you know best.

---

## 1. Theory — workflow with AI vs. an Agent

### The linear workflow (what we're leaving behind)

```
 Ticket ──> [ LLM: "fix this" ] ──> patch ──> tests ──> done (right or wrong)
```

The path is fixed. If the patch is wrong, the pipeline still ends. Intelligence
is applied once, at one step, and the code around it decides *what happens
next* — not the model.

### The agent (what we're building)

```
            ┌──────────────────────────────────────────────┐
            │                                              │
            v                                              │
        Thought ──> Action (tool) ──> Observation ─────────┘
            │
            v  (when confident)
        Final Answer ──> Status Report
```

The LLM sits **in the control loop**, not in a step. After every tool result
it re-decides what to do next. A failing test stops being a dead end and
becomes feedback for the next thought. That single architectural change is the
whole difference: a workflow executes a plan; an agent *keeps planning*.

### Memory

| Type | In this demo | In production |
|---|---|---|
| Short-term | The message history (`Thought/Action/Observation` turns) | Same — the conversation window |
| Long-term | The markdown reports in `reports/` + the fixed files | Vector stores, issue trackers, codebase itself |

---

## 2. Agentic design patterns, and where to see them

| Pattern | What it is | Where it happens in this repo |
|---|---|---|
| **ReAct** (Reason + Act) | Interleave reasoning and tool calls, using observations as new context | `python-agent/agent.py` → `Agent.run()` · `ts-agent/src/agent.ts` → `Agent.run()` |
| **Reflection** | The agent consumes its own results and corrects course | Tickets 02/03 are designed so a naive first fix still fails tests; the red suite is fed back as an `Observation` and the loop continues |
| **Multi-Agent** | Several specialized agents hand work to each other | `--qa` spawns a **QA agent** that reviews the developer agent's diff + test results and can REJECT, forcing one revision round |

---

## 3. Architecture

```
                       ┌─────────────────────────── mini-agent-demo ──────────────────────────┐
                       │                                                                      │
  ticket.md ──────>  Agent loop (ReAct)  ──────>  LLM brain (selectable provider)              │
                       │   Thought → Action        claude | glm | deepseek | gpt | mock         │
                       │   Observation ←           (same chat interface for every provider)     │
                       │                                                                      │
                       v   Tools = the agent's "skills" (MCP servers in production)              │
                 ┌──────────┬──────────┬──────────┬──────────┬──────────┐                         │
                 │list_files│read_file │search_code│apply_fix │run_tests │                         │
                 └──────────┴──────────┴──────────┴──────────┴──────────┘                         │
                       │                        pytest (python) · node --test (typescript)         │
                       v                                                                      │
                 tasks/01-easy · 02-medium · 03-hard  (buggy code + AAA tests + solutions)       │
                       v                                                                      │
                 reports/TICKET-*.md  (status report = long-term memory)                        │
                       └──────────────────────────────────────────────────────────────────────┘
```

### The tools

| Tool | Purpose | Sandbox rule |
|---|---|---|
| `list_files` | Explore the task folder | Read-only, inside task folder |
| `read_file` | Inspect a source file | Read-only, inside task folder |
| `search_code` | Grep the task folder | Read-only, inside task folder |
| `apply_fix` | Overwrite a file with the fix | Writes `<file>.bak` backup first |
| `run_tests` | Execute the unit test suite | pytest / node --test, 180 s timeout |

> In a real setup these would be served over **MCP** (Model Context Protocol)
> exactly like the previous talk in this series demonstrated. The loop you see
> here is the same one a production agent runs — only the tool transport
> changes.

### The status report

Every run ends with a console box and writes `reports/TICKET-*.md`:

```
┌────────────────────────────────────────────────────────────┐
│  Ticket            TICKET-101                              │
│  Difficulty        Easy                                    │
│  Language          python                                  │
│  Provider          mock (offline-scripted)                 │
│  Iterations        5                                       │
│  Files changed     python/src/text_utils.py                │
│  Tests before      FAILED (4 failed)                       │
│  Tests after       PASSED (4 passed)                       │
│  QA verdict        APPROVE                                 │
│  Status            PASS - bug fixed, suite green           │
└────────────────────────────────────────────────────────────┘
```

---

## 4. Setup

Requirements: **Python 3.12+** (only stdlib; pytest for the task suites) and
**Node 20+**.

```bash
# 1) TypeScript agent dependencies (typescript + tsx, dev-only)
cd ts-agent && npm install && cd ..

# 2) API keys: copy .env.example to .env and fill ONE (or more) of them
copy .env.example .env      # Windows
cp .env.example .env        # macOS / Linux
```

| Provider | Env var | Default model | Endpoint style |
|---|---|---|---|
| `claude` | `ANTHROPIC_API_KEY` | `claude-sonnet-5-5` | Anthropic Messages |
| `glm` | `GLM_API_KEY` | `glm-5.4` | OpenAI-compatible (z.ai) |
| `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-v4-pro` | OpenAI-compatible |
| `gpt` | `OPENAI_API_KEY` | `gpt-5.5` | OpenAI-compatible |

Defaults and the model menu were verified against each provider's live
`GET /models` listing. Some models (e.g. `gpt-5.5`) only accept the default
temperature — both clients detect that error and retry without the parameter
automatically.

Provider selection precedence: `--provider` flag > `LLM_PROVIDER` env var >
auto-detect (first key found) > **mock** (offline, deterministic — the expo
fallback). Override models with `--model` or `LLM_MODEL`, and endpoints with
`<PROVIDER>_BASE_URL`.

---

## 5. Running the demo

```bash
# Python agent, real LLM (auto-detected), Python task
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python

# TypeScript agent, explicit provider + QA reviewer (multi-agent pattern)
cd ts-agent
npm run agent -- --ticket ../tasks/02-medium/ticket.md --lang typescript --provider glm --qa

# Fully offline (deterministic scripted brain — always green, zero risk)
python python-agent/agent.py --ticket tasks/03-hard/ticket.md --lang python --provider mock --qa

# Restore all tasks to their buggy state between demos (also clears reports/)
python python-agent/agent.py --reset
cd ts-agent && npm run reset
```

### Interactive model selection

Run **without** `--provider` from an interactive terminal (or pass `--select`
to force it) and the agent opens a numbered menu:

```
============================================================
  Choose the LLM brain for this run
============================================================
  1. claude    (default model: claude-sonnet-5-5)
  2. glm       (default model: glm-5.4)
  3. deepseek  (default model: deepseek-v4-pro)
  4. gpt       (default model: gpt-5.5)
  5. mock      (offline, deterministic)
  Provider [1-5, Enter = 1, or type its name]: 3

  deepseek models:
  1. deepseek-v4-pro  <- default
  2. deepseek-flash
  Model [number, Enter = default, or type any model ID]:
```

Only providers whose key is present (`.env` or environment) are listed. The
second menu shows well-known model suggestions and accepts **any model ID**
typed verbatim — press Enter for the default. Great at an expo: let the
audience pick the brain.

Non-interactive selection still works everywhere: `--provider`,
`--model`, `LLM_PROVIDER` / `LLM_MODEL` env vars (they also suppress the menu).

Flags: `--lang python|typescript` · `--provider claude|glm|deepseek|gpt|mock` ·
`--model <id>` · `--select` · `--qa` · `--max-iters N` (default 8).

Exit code `0` = suite green, `1` = still red, `2` = configuration error.

---

## 6. Task catalog

| Task | Ticket | Difficulty | Language | Bug family | What it teaches |
|---|---|---|---|---|---|
| `01-easy` | TICKET-101 | Easy | py + ts | `slugify` joins with `_` instead of `-` | The happy-path loop: baseline → read → fix → green |
| `02-medium` | TICKET-102 | Medium | py + ts | Swapped loyalty rates (py) · exclusive `>` thresholds (ts) | **Reflection**: fixing one branch is not enough, the suite says so |
| `03-hard` | TICKET-103 | Hard | py + ts | LPT scheduler with two interacting bugs (py) · linear backoff + raw rethrow (ts) | Multi-iteration self-correction; tests as specification |

Each task folder contains: `ticket.md` (the input file the agent receives),
`python/` + `typescript/` (buggy source + AAA tests), and `solution/` (the
answer key — also used by mock mode).

---

## 7. Unit tests follow AAA

Every test in every task is written with the **Arrange / Act / Assert**
pattern and labeled, so the audience reads good tests while the agent fixes
bad code:

```python
def test_platinum_gets_15_percent():
    # Arrange
    price = 100.0
    tier = "platinum"
    expected = 85.0

    # Act
    result = apply_discount(price, tier)

    # Assert
    assert result == expected
```

One behavior per test, one assert per behavior — which is exactly why the
suite can pinpoint *which* acceptance criterion is still broken and the agent
can use that as feedback.

---

## 8. Live demo script

See **[docs/EXPO_GUIDE.md](docs/EXPO_GUIDE.md)** for a minute-by-minute
presenter script, the exact commands to paste, talking points, the offline
plan B and how to reset between shows.

---

## 9. Safety rails & what production would add

| Demo rail | Production upgrade |
|---|---|
| Path sandbox scoped to the task folder | Container/VM isolation, network policies |
| `--max-iters 8` loop cap | Budget/cost guards, deadlock detection |
| `.bak` backup + `--reset` | Git branches, reviewable diffs, PR workflow |
| Full-file `apply_fix` | Patch/diff application with conflict handling |
| QA agent APPROVE/REJECT | Human approval gates (human-in-the-loop) |
| Console + markdown report | Observability: tracing, evals, regression tracking |

## 10. Repository layout

```
mini-agent-demo/
├── README.md                  ← you are here
├── .env.example               ← copy to .env, add one API key
├── docs/EXPO_GUIDE.md         ← presenter script for the live demo
├── python-agent/              ← agent in Python (stdlib only)
│   ├── agent.py               ← the ReAct loop + CLI
│   ├── llm.py                 ← multi-provider brain + MockLLM
│   ├── tools.py               ← the 5 tools (skills) + sandbox
│   └── report.py              ← colored trace + status report
├── ts-agent/                  ← the same agent in TypeScript
│   └── src/{llm,tools,agent,report,main}.ts
└── tasks/
    ├── 01-easy/  {ticket.md, python/, typescript/, solution/}
    ├── 02-medium/ ...
    └── 03-hard/  ...
```

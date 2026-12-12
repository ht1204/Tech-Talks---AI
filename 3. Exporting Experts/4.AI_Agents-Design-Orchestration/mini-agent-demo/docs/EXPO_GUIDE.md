# Expo guide — presenting the mini-agent live

A 12-minute script for a booth or stage demo. Every command is copy-pasteable
and uses forward slashes, so they work in PowerShell, cmd, Git Bash and WSL.
All commands assume the terminal is at `mini-agent-demo/` unless noted.

Before the expo: run `python python-agent/agent.py --reset` once so all tasks
are in their buggy (red) state, and paste your API key into `.env` — or skip
keys entirely and use `--provider mock` everywhere (plan B, see below).

---

## How to run the agents (start here)

There are **two agents** and **one shared task folder**:

| Agent | Folder | Runs with | Works on |
|---|---|---|---|
| Python agent | `python-agent/` | `python python-agent/agent.py ...` | `--lang python` and `--lang typescript` |
| TypeScript agent | `ts-agent/` | `npm run agent -- ...` (run it from inside `ts-agent/`) | `--lang typescript` and `--lang python` |

Both are the same agent (same ReAct loop, same tools) implemented in two
languages — pick whichever fits the moment, or show both.

### Step 0 — one-time setup (do this once, before the expo)

Open a terminal in `mini-agent-demo/`:

```bash
# 1) Install the TypeScript agent's dependencies (typescript + tsx, dev-only)
cd ts-agent
npm install
cd ..

# 2) Add one API key (or leave it empty and always use --provider mock)
copy .env.example .env      # Windows cmd/PowerShell (Git Bash: cp)
notepad .env

# 3) Put the tasks in their buggy (red) state
python python-agent/agent.py --reset
```

No other install steps: the Python agent uses only the standard library
(pytest is already on this machine for the task suites).

### Step 1 — run the Python agent

Terminal in `mini-agent-demo/`:

```bash
# Easy ticket, real LLM — with no --provider given, a menu lets you pick
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python

# Same, with the QA reviewer agent (multi-agent pattern)
python python-agent/agent.py --ticket tasks/03-hard/ticket.md --lang python --qa

# Fully offline / no key / deterministic
python python-agent/agent.py --ticket tasks/02-medium/ticket.md --lang python --provider mock

# Pick a specific brain directly (no menu)
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python --provider deepseek

# Force the menu even when a provider would be auto-detected
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python --select
```

### Step 2 — run the TypeScript agent

**`cd` into `ts-agent/` first** (the npm script needs that folder):

```bash
cd ts-agent

# Easy ticket, real LLM — menu opens to pick provider + model
npm run agent -- --ticket ../tasks/01-easy/ticket.md --lang typescript

# Hard ticket with the QA reviewer
npm run agent -- --ticket ../tasks/03-hard/ticket.md --lang typescript --provider deepseek --qa

# Fully offline / no key
npm run agent -- --ticket ../tasks/02-medium/ticket.md --lang typescript --provider mock

cd ..
```

Note the `--` after `npm run agent` — it separates npm's own flags from the
agent's flags. Ticket paths are relative to `ts-agent/`, hence the `../tasks/...`.

### The provider/model menu (interactive selection)

Run **without** `--provider` from an interactive terminal, or pass `--select`
to force it, and the agent asks you (or the audience!) which brain to use:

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
model menu accepts a number, Enter for the default, or **any model ID typed
verbatim**. Passing `--provider` / `--model` or setting `LLM_PROVIDER` /
`LLM_MODEL` skips the menu (script-friendly).

### Step 3 — reset between demos

After any run the fixed file keeps a `.bak` backup. Restore all tasks to red
state (also clears `reports/`):

```bash
# from mini-agent-demo/
python python-agent/agent.py --reset

# or from ts-agent/
cd ts-agent && npm run reset
```

### Flags both agents understand

| Flag | Values | Meaning |
|---|---|---|
| `--ticket` | path to a `ticket.md` | the bug ticket the agent works on (required) |
| `--lang` | `python` \| `typescript` | which language's implementation to fix |
| `--provider` | `claude` \| `glm` \| `deepseek` \| `gpt` \| `mock` | the LLM brain (default: menu in a TTY, else auto-detect key, else mock) |
| `--model` | model id | override the provider's default model |
| `--select` | flag | force the interactive provider/model menu |
| `--qa` | flag | enable the QA reviewer agent (APPROVE/REJECT + one revision round) |
| `--max-iters` | number | loop safety cap (default 8) |
| `--reset` | optional dir | restore `.bak` files, clean caches/reports, exit |

Exit code: `0` = suite green · `1` = still red · `2` = configuration error
(missing key, unknown flag, ticket not found). If an LLM call fails (bad key,
no credit balance), the agent stops with a clean error and a hint instead of
a traceback.

---

## Timeline

### 0:00 — 2:00 · The story: workflows don't correct themselves

Draw (or show the README diagram of) the two flows:

> "A workflow with AI is a pipe: ticket in, patch out. If the model is wrong,
> the pipeline ends wrong. An agent puts the model in the control loop: it
> calls a tool, **looks at the result**, and decides the next step. A failing
> test is not a dead end anymore — it's feedback."

Point at the loop: `Thought → Action → Observation → …`. Mention the two
memories: the chat history (short-term) and the reports folder (long-term).

### 2:00 — 5:00 · Easy task: watch the loop think

```bash
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python
```

Optional crowd-pleaser: run it without `--provider` and let the **audience
pick the brain** in the menu.

Narrate while it runs:

- **Iteration 1** — "First move: it runs the tests *before* touching anything.
  Red baseline. It just proved the bug exists."
- **Iteration 2** — "Now it reads the file from the ticket. That's a tool
  call — in production this would be an MCP server."
- **Iteration 3** — "It proposes the fix and writes the file. Note the `.bak`
  backup: everything is reversible."
- **Iteration 4** — "It re-runs the suite. Green."
- **Final** — "Status report: tests before FAILED, after PASSED. The report is
  also saved to `reports/` — that's its long-term memory."

Show the report box. Say the exit code is 0 — it's scriptable, CI-friendly.

### 5:00 — 7:30 · Medium task: reflection — the loop earns its keep

```bash
python python-agent/agent.py --ticket tasks/02-medium/ticket.md --lang python --provider deepseek
```

Key beat — the hook of the whole demo:

> "This bug has **two** wrong branches. A model that only glances at the code
> fixes one, re-runs the tests, and the suite says: *still failing, here is
> the exact criterion*. That Observation goes back into the loop as context.
> Second fix, green. That is self-correction — no human in the loop."

(With a real LLM you may genuinely see the two-round behavior. The mock
applies the known-good solution directly — if you run mock mode here, tell
the audience the offline brain skips the struggle, and show the two failing
tests in the baseline instead.)

### 7:30 — 10:00 · Hard task + multi-agent: developer + QA

```bash
cd ts-agent
npm run agent -- --ticket ../tasks/03-hard/ticket.md --lang typescript --provider deepseek --qa
cd ..
```

Two things to point out:

1. **Same agent, other language, other brain.** The TypeScript port runs the
   identical ReAct loop; `--provider` swaps claude/glm/deepseek/gpt behind one
   interface. Swap the flag live if someone asks.
2. **The QA agent.** After the developer finishes, a second agent reviews the
   ticket + the original code + the patch + the test run and votes
   APPROVE/REJECT. On REJECT, the developer gets one revision round. That's
   the multi-agent pattern — specialization with a hand-off.

### 10:00 — 12:00 · Wrap-up + Q&A

Reset live so the next show starts clean:

```bash
python python-agent/agent.py --reset
```

Closing line:

> "Everything you saw is ~600 lines: a loop, five tools, and a brain behind
> one interface. What changes in production is the *plumbing*: tools over
> MCP, sandboxes, diffs instead of full files, humans in the approval loop.
> The architecture you just watched think is the same one."

---

## Plan B — offline / no keys / flaky venue Wi-Fi

Use the deterministic brain; the loop, tools, tests and report are all real,
only the reasoning is scripted:

```bash
python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python --provider mock --qa
cd ts-agent ; npm run agent -- --ticket ../tasks/01-easy/ticket.md --lang typescript --provider mock --qa ; cd ..
```

Mock mode always ends green — it reads the answer from `tasks/*/solution/`.
Say it out loud; honesty plays well.

## Cheat sheet of commands

| Goal | Command |
|---|---|
| Easy, python, menu selection | `python python-agent/agent.py --ticket tasks/01-easy/ticket.md --lang python` |
| Medium, typescript, DeepSeek | `cd ts-agent; npm run agent -- --ticket ../tasks/02-medium/ticket.md --lang typescript --provider deepseek` |
| Hard + QA agent | `cd ts-agent; npm run agent -- --ticket ../tasks/03-hard/ticket.md --lang typescript --provider deepseek --qa` |
| Force the provider/model menu | add `--select` |
| Any task, fully offline | add `--provider mock` |
| Show the tests are really red | `python -m pytest tasks/01-easy/python/tests -q` |
| Reset between shows | `python python-agent/agent.py --reset` |
| Read a saved report | open `reports/TICKET-*.md` |

## Likely questions (and short answers)

- **"What stops it from looping forever?"** — `--max-iters 8`, a hard cap on
  iterations; plus tool errors return as Observations instead of exceptions.
- **"How is this different from a workflow?"** — The workflow's control flow
  is in your code; here the model chooses the next action after every
  observation. Change the ticket, the trajectory changes.
- **"Where are the Skills/MCP from the previous talk?"** — The five tools are
  the skills. Same loop; in production they'd be served over MCP so any agent
  (not just FixBot) can use them.
- **"Can it break my machine?"** — Every file path is sandboxed to the task
  folder; writes are `.bak`-backed; `--reset` restores pristine state.
- **"Does it write tests?"** — Not in this demo; it fixes code *against*
  existing tests. A test-writing agent is a great next iteration to discuss.
- **"Which model should I pick?"** — Any of them runs the same loop; the menu
  (or `--model`) makes the brain swappable mid-story, which is the point.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Missing ..._API_KEY` | Fill `.env` (copy from `.env.example`) or add `--provider mock` |
| `Insufficient balance` / HTTP 400/429 | That provider's account needs credits — pick another in the menu, or use `--provider mock` |
| LLM reply not parsed | Model drift; keep temperature 0 (already set), try a stronger model via `--model` |
| `No module named pytest` | The ts-agent probes `PYTHON`/`python`/`python3`/`py -3`; set `PYTHON` to a full path if needed |
| TS tests not found | Run the ts-agent from `ts-agent/` (npm scripts do this for you) |
| Colors look wrong | Use Windows Terminal / a modern terminal; output stays readable without color |
| Agent already green | You forgot `--reset` after the previous show |
| Path errors like `python-agentagent.py` | Your shell ate a backslash — use the forward-slash commands from this guide |

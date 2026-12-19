# LLM Guardrails: Safety & Shipping — Interactive Lab

A presentation companion app for the talk **"LLM Guardrails, Safety & Shipping"**.
It teaches how guardrails keep an LLM system's inputs and outputs within
acceptable bounds — and then lets you **build a Guard, attack it, and watch
every check, block, redaction, retry and human approval happen live**, with a
switchable multi-provider LLM backend (Claude, OpenAI, GLM, DeepSeek and a
**local Ollama** model).

Built with the same stack and layered architecture as the previous demos in
this talk series (`AI-Agents-Design-Orchestration-demo`): React 19 + Vite
frontend, Express proxy server for secure API calls, and a Mock mode that
works fully offline for rehearsal.

## 🎯 What it demonstrates

**Tab 1 — 🛡️ Foundations** · `Learn | Pipeline Map | Tooling`
- What guardrails are and why LLM apps need them (variable quality, prompt
  overrides, uncontrolled content, inconsistent structure)
- The **7 guardrail types** and the **LLM-specific OWASP Top 10** risks they map to
- **Where guardrails live**: an interactive pipeline map — Untrusted Input →
  Input Guard → Model/Agent → Output Guard → Human Approval → Consequential
  Action — click any stage to inspect its checks
- The check+action model (allow / block / rewrite / escalate), deterministic
  vs model-based checks, defense in depth
- Build-vs-buy tooling (Presidio, Prompt Guard, Lakera, NeMo Guardrails,
  Guardrails AI, Llama Guard, Bedrock Guardrails…) and integrations

**Tab 2 — 🧪 Validator Lab** · `Explore | Workbench | Compare`
- The **6 guardrails every LLM system needs**: jailbreak/injection, topic/policy,
  PII/data leak, format/structure, toxicity, groundedness (+ secrets & input
  length utilities)
- **The Workbench**: pick an attack preset (prompt injection, jailbreak+exfil,
  PII leak, off-domain legal request, toxicity, flaky JSON, hallucination
  bait…) or write your own → configure the Guard (toggle validators, strict
  mode, groundedness threshold, LLM judges, repair retries) → run the pipeline
  and inspect the verdict, per-validator pass/fail chips with latencies,
  before/after **redaction diffs**, retry-with-feedback, and the full execution
  trace. The Guard is rendered as a JSON spec (the Guardrails AI concept).
- **Compare**: the same input through the same Guard across multiple models —
  verdicts, failed checks, latency, tokens — plus a **guardrails ON vs OFF**
  A/B view that shows exactly what the guard catches.

**Tab 3 — 🚢 Shipping Simulator** · `Concepts | Configure | Simulate`
- Scenario: the **MeridianCargo parcel-shipping support bot** (tracking,
  delivery policy, reschedules, refunds)
- Input guard → model → output guard → **action classification** → **blast-radius
  tiering** (read / write / payment / external / restricted) →
  **human-in-the-loop approval** (approve / deny / **edit the exact command**,
  with a decision note) → **immutable audit log**
- Observability: per-validator trigger counts, verdict history, block-rate
  signals — the production telemetry you'd ship to your monitoring stack
- Concepts: HITL best practices, dry-run-then-apply, tier-by-blast-radius,
  OWASP excessive-agency fix, what "shippable" requires (observability, evals
  as gates, least privilege, secrets & audit, EU AI Act 2026)

## 🧠 The global LLM selector

The top bar controls generation: **provider** (Claude / OpenAI / GLM /
DeepSeek / **Ollama local**), **model** (presets or a custom model ID) and **mode**:

- 🧪 **Mock** — deterministic, offline simulation of every step. No key, no
  network. Ideal for rehearsal.
- 🌐 **Live** — real LLM calls through the local proxy server (keys stay
  server-side).

The Workbench and Simulator additionally let you assign a **separate judge
model** — e.g. a cheap classifier for validators, a flagship for generation —
demonstrating "match model to task".

## 🔌 Local model via Ollama

Ollama is a first-class provider: the server probes
`http://127.0.0.1:11434/api/tags` at startup and lists every
completion-capable model you have installed (no API key needed). Any local
model (e.g. `qwen2.5:1.5b`) can be the generator *and* the judge — guardrail
judges are a great fit for small local models.

### Step-by-step local setup

1. **Install Ollama** — https://ollama.com/download
   - **Windows:** run `OllamaSetup.exe` (installs to your user profile and
     auto-starts the daemon on login)
   - **macOS:** `brew install ollama` or the `.dmg` app
   - **Linux:** `curl -fsSL https://ollama.com/install.sh | sh`

2. **Verify the daemon is running**
   ```bash
   ollama --version            # CLI installed
   ollama list                 # daemon up → lists installed models
   ```
   If `ollama list` can't connect, start the daemon manually:
   ```bash
   ollama serve                # keep this terminal open (or launch the desktop app)
   ```

3. **Pull a model** — recommended starter (≈1 GB, runs on most laptops,
   completion + tool support):
   ```bash
   ollama pull qwen2.5:1.5b
   ```
   Other good options: `llama3.2:3b` / `qwen2.5:7b` (better quality, needs
   more RAM), `llama3.2:1b` (smallest). List everything with
   `ollama run <model>` to test it interactively, then `/bye` to exit.

4. **Wire it into the lab** — nothing to configure: `.env` already points
   `OLLAMA_BASE_URL=http://127.0.0.1:11434/v1` and no API key is needed.
   Start the lab (`npm start`), then in the top bar:
   - switch **Mode → 🌐 Live**
   - pick **Provider → Ollama (local)** — the green dot confirms the daemon
     is reachable and your pulled model appears in the **Model** dropdown
   - optionally assign the local model as the **judge** in the Workbench or
     Simulator (cheap, fast validation calls)

5. **Verify the full loop** — `http://localhost:3002/health` shows Ollama
   as ready; the Workbench **Injection** preset with Ollama selected is the
   fastest live smoke test.

Cloud-routed models (`*:cloud`) are **validated live** with a 1-token call
before they're offered in the catalog — retired models (HTTP 410) or ones
requiring ollama.com billing (HTTP 402) are skipped automatically and logged
at startup, so the UI dropdown only ever shows models that actually work.

## 📁 Project structure

```
LLM-Guardrails-Safety-Shipping-lab/
├── src/
│   ├── components/          # Nav, SubTabs, ExecutionTrace, PipelineDiagram,
│   │                        # VerdictBanner, RedactionDiff, HitlPanel,
│   │                        # AuditLogTable, SignalPanel, ValidatorConfig, MetricsBar
│   ├── sections/            # Top-level tabs: Foundations, Lab, Simulator
│   ├── hooks/               # useLlmConfig, useGuardRun, useSimRun (HITL playback)
│   ├── services/            # guardrailsEngine (async generator pipeline),
│   │                        # validators (deterministic checks), judgePrompts
│   │                        # (LLM judges), llmService (proxy client)
│   ├── constants/           # Educational content + scenario data
│   ├── utils/               # formatters, metrics, geometry (SVG layout)
│   ├── styles/              # theme.css + responsive.css (safety-amber theme)
│   ├── App.jsx              # Persistent 3-tab shell + global LLM state
│   └── main.jsx
├── server/                  # Express proxy server (port 3002)
│   ├── index.js             # /health, /api/providers, /api/llm/complete
│   └── llm/                 # catalog.js (5 providers + Ollama probe) + adapter.js
├── scripts/smoke.mjs        # Offline engine assertions (npm run smoke)
├── .env.example             # Template for your API keys
└── package.json             # Unified scripts (frontend + backend)
```

## 🚀 Quick setup

### Prerequisites
- Node.js 16+
- Optional: at least one API key (Anthropic, OpenAI, Z.ai, DeepSeek) and/or
  [Ollama](https://ollama.com) running locally with any completion model

### Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create your `.env`** (copy `.env.example`) and fill in the keys you have:
   ```bash
   ANTHROPIC_API_KEY=sk-ant-...
   OPENAI_API_KEY=sk-...
   GLM_API_KEY=...
   DEEPSEEK_API_KEY=...
   OLLAMA_BASE_URL=http://127.0.0.1:11434/v1   # optional override
   ```

3. **Start everything with one command**
   ```bash
   npm start
   ```
   This launches:
   - Backend proxy server → http://localhost:3002
   - Frontend React app → http://localhost:5173

4. **Open** http://localhost:5173 — the top bar starts in 🧪 **Mock**, which
   works with zero configuration. Switch to 🌐 **Live** (pick Ollama for a
   fully local loop) when you want real model calls.

### Available scripts

```bash
npm start          # Frontend + backend (recommended)
npm run dev        # Frontend only (port 5173)
npm run dev:server # Backend only (port 3002)
npm run smoke      # Offline engine assertions (no server needed)
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # ESLint
```

## 🔧 How the LLM proxy works

Browsers cannot call provider APIs directly (CORS + key exposure), so the
frontend talks to a local Express server which normalizes every provider into
one interface:

```
Browser (React) → Proxy (Express) → Anthropic SDK | OpenAI | GLM (Z.ai) | DeepSeek | Ollama (local)
                    (keys in .env)     └────────── unified response ──────────┘
```

Every completion returns `{ provider, model, text, reasoning?, usage, latencyMs }`
regardless of vendor, so the engines and UI treat all models identically.
Ollama needs no key — its OpenAI-compatible endpoint is called key-less and
the model list is probed live from `/api/tags`.

**Thinking-model aware:** GLM and DeepSeek-reasoner spend tokens on a
reasoning phase that counts against `max_tokens` — a small budget can starve
the answer entirely (HTTP 200, `finish_reason=length`, empty content). The
adapter handles this three ways: judge/classifier calls pass
`disableThinking` (GLM: `thinking: {type: "disabled"}`), DeepSeek-reasoner
gets a guaranteed reasoning headroom, and any starved response is retried
once with reasoning off / a bigger budget. Judges also **fail open**: if a
judge call errors, the run degrades to the deterministic verdict with a
visible "judge failed open" badge instead of aborting.

## 🛡️ How the guardrail engine works

`src/services/guardrailsEngine.js` is an async generator that yields trace
events. The pipeline:

```
input guard (deterministic + optional LLM judges)
   ├─ block      → BLOCKED AT INPUT (never reaches the model)
   ├─ redact     → PII masked before inference
   └─ flag       → domain reminder injected into the system prompt
generation (Mock: scripted violations | Live: any provider)
   └─ retry loop with guardrail feedback (repair, max N retries)
output guard (topic, PII, toxicity, groundedness, JSON schema)
   ├─ redact     → masked before leaving the system
   ├─ fail       → retry with feedback, else ESCALATE for human review
action gate (simulator): classify the requested action → tier by blast radius
   ├─ read       → auto-run (logged)
   ├─ restricted → blocked by policy (logged)
   └─ approval   → human approves / denies / edits the exact command → audit log
```

Deterministic validators are real: regex PII detection with masking
(email/phone/SSN/card), injection & jailbreak patterns, secret patterns
(sk-…, ghp_…), topic allow/deny lists, toxicity word-list, JSON schema
validation, and a claim-overlap groundedness check against the retrieved
sources. LLM judges (injection, topic, toxicity, groundedness) add the
semantic layer in Live mode.

## 🧪 Verifying your setup

- `npm run smoke` — asserts all 15 mock scenarios end in the expected verdict
- `http://localhost:3002/health` — server status and which providers are ready
- The Workbench with the **Injection** preset is the fastest smoke test
- The top bar shows a green/red dot for the selected provider

## 🎨 Responsiveness

The UI adapts at every width (CSS in `src/styles/responsive.css`):
- ≥1024px: full two-column workbenches
- 768–1023px: split grids collapse to one column
- <768px: tab labels collapse to icons, LLM bar wraps, diagrams scale via
  `viewBox`, tables scroll
- `prefers-reduced-motion` disables all animations

## 🔒 Security

- API keys live **only** in the server-side `.env` (git-ignored)
- The `/api/providers` endpoint exposes key *status*, never the keys
- All rendered markdown is HTML-escaped before display
- Secrets pasted into the Workbench are detected and **never reach the model**

---

**Built with React + Vite | Claude, OpenAI, GLM, DeepSeek & Ollama via a local proxy**

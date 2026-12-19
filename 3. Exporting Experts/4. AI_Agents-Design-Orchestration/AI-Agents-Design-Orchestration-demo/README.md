# AI Agents: Design & Orchestration — Interactive Demo

A presentation companion app for the talk **“AI Agents: Design & Orchestration”**.
It teaches AI engineers how agent **design patterns** work — and then lets you
**orchestrate a simulated agent team** that applies those patterns, with a
switchable multi-provider LLM backend (Claude, OpenAI, GLM, DeepSeek).

Built with the same stack and layered architecture as the previous demo in this
talk series (`AI-Agents-MCP-demo`): React 19 + Vite frontend, Express proxy
server for secure API calls, and a Mock mode that works fully offline for
rehearsal.

## 🎯 What it demonstrates

**Tab 1 — 🧭 Foundations**
- The three pillars of every agent: **Model, Tools, Instructions**
- The autonomy spectrum: **Augmented LLM → Workflow → Agent**, and when (not) to build an agent
- Model selection and the **3-step optimization framework** (Evaluate → Target → Optimize)
- **Model Sandbox**: fire the same prompt at Claude / OpenAI / GLM / DeepSeek and compare answers, latency and token usage live

**Tab 2 — 🧩 Design Patterns** (all 8, each with diagram + lab + blueprint)
1. Single Agent
2. Multi-Agent Pattern
3. Prompt Chaining (with programmatic quality gates)
4. Routing Pattern (intent classification → specialized handlers)
5. Parallelization (fan-out + aggregate, real `Promise.all`)
6. Orchestrator-Worker (dynamic JSON task decomposition)
7. Reflection (generate → critique → refine, with rubric scoring)
8. ReAct Pattern (Thought → Action → Observation, with **real deterministic tools**)

**Tab 3 — 🎼 Orchestration Simulator**
- The 7-step orchestration process (Plan → Select → Implement → Assign → Execute → Share → Optimize)
- 4 topologies: **Sequential, Concurrent, Handoff, Group Chat**
- 3 control structures: **Centralized, Decentralized, Federated**
- Guardrails: step budget, token budget, policy-engine checks, **human-in-the-loop approval gate**
- A configurable agent roster with **per-agent LLM assignment** (match model to task)
- Playback controls: Run / Pause / Step / Reset, animated message-flow canvas, shared blackboard and live metrics

## 🧠 The global LLM selector

The top bar controls every live execution: **provider** (Claude / OpenAI / GLM /
DeepSeek), **model** (presets or a custom model ID) and **mode**:

- 🧪 **Mock** — deterministic, offline simulation of every step. No key, no network. Ideal for rehearsal.
- 🌐 **Live** — real LLM calls through the local proxy server (keys stay server-side).

The Orchestration **Configure** tab additionally lets you assign a *different*
provider/model per agent (e.g. a cheap GLM-4.5-Air for workers, a flagship like
Claude Sonnet 5.5 or GLM-5.4 for the orchestrator) — demonstrating “match model to task”.

Per-agent selection resolves as a **pair**: an agent with a provider override
never inherits the global top-bar model (it belongs to a different provider's
API). Leaving the model dropdown on the provider's default sends no model ID,
and the proxy falls back to that provider's own configured default — so a mix
of global + per-agent providers always routes model IDs to the right endpoint.

## 📁 Project structure

```
AI-Agents-Design-Orchestration-demo/
├── src/
│   ├── components/          # Presentation: Nav, SubTabs, PatternDiagram,
│   │                        # ExecutionTrace, OrchestrationCanvas, LifecycleStepper,
│   │                        # MetricsBar, SectionHeader, Footer
│   ├── sections/            # Top-level tabs: Foundations, Patterns, Orchestration
│   ├── hooks/               # useLlmConfig, usePatternRunner, useOrchestrationSim
│   ├── services/            # llmService (proxy client), patternEngine (8 patterns),
│   │                        # orchestrationEngine (topologies + guardrails), toolService
│   ├── constants/           # Educational content and configuration data
│   ├── utils/               # formatters, metrics, geometry (SVG layout)
│   ├── styles/              # theme.css + responsive.css
│   ├── App.jsx              # Persistent 3-tab shell + global LLM state
│   └── main.jsx
├── server/                  # Express proxy server
│   ├── index.js             # /health, /api/providers, /api/llm/complete, /api/tools
│   └── llm/                 # catalog.js (providers) + adapter.js (unified calls)
│   └── tools/reactTools.js  # Deterministic ReAct tools
├── .env.example             # Template for your API keys
└── package.json             # Unified scripts (frontend + backend)
```

## 🚀 Quick setup

### Prerequisites
- Node.js 16+
- At least one API key: Anthropic, OpenAI, Z.ai (GLM) or DeepSeek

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
   DEEPSEEK_API_KEY=sk-...
   # GLM endpoint defaults to the Z.ai Coding Plan endpoint; override if needed:
   # GLM_BASE_URL=https://api.z.ai/api/coding/paas/v4
   ```

3. **Start everything with one command**
   ```bash
   npm start
   ```
   This launches:
   - Backend proxy server → http://localhost:3001
   - Frontend React app → http://localhost:5173

4. **Open** http://localhost:5173 — switch the top-bar mode to 🌐 **Live LLM** when you want real model calls. 🧪 **Mock** works with zero configuration.

### Available scripts

```bash
npm start          # Frontend + backend (recommended)
npm run dev        # Frontend only (port 5173)
npm run dev:server # Backend only (port 3001)
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # ESLint
```

## 🔧 How the LLM proxy works

Browsers cannot call provider APIs directly (CORS + key exposure), so the
frontend talks to a local Express server which normalizes every provider into
one interface:

```
Browser (React) → Proxy (Express) → Anthropic SDK | OpenAI | GLM (Z.ai) | DeepSeek
                   (keys in .env)     └────────── unified response ──────────┘
```

Every completion returns `{ provider, model, text, reasoning?, usage, latencyMs }`
regardless of vendor, so the engines and UI treat all models identically.

**Thinking-model aware:** GLM and DeepSeek-reasoner spend tokens on a reasoning
phase that counts against `max_tokens` — a small budget (e.g. 900 per agent
step) can starve the answer entirely (HTTP 200, `finish_reason=length`, empty
content). The adapter handles this three ways: classifier-style calls pass
`disableThinking` (GLM: `thinking: {type: "disabled"}`), DeepSeek-reasoner gets
a guaranteed reasoning headroom, and any starved response is retried once with
reasoning off / a tripled budget — so Live simulations never die with an
"empty response" error.

## 🧪 Verifying your setup

- `http://localhost:3001/health` — server status and which keys are configured
- The **Model Sandbox** (Foundations → ⚡) is the fastest way to smoke-test each provider
- The top bar shows a green/red key dot for the selected provider

## 🎨 Responsiveness

The UI adapts at every width (CSS in `src/styles/responsive.css`):
- ≥1024px: full two-column layouts
- 768–1023px: split grids collapse to one column
- <768px: tab labels collapse to icons, LLM bar wraps, diagrams scale via `viewBox`, tables scroll

## 🔒 Security

- API keys live **only** in the server-side `.env` (git-ignored)
- The `/api/providers` endpoint exposes key *status*, never the keys themselves
- All rendered markdown is HTML-escaped before display

---

**Built with React + Vite | Claude, OpenAI, GLM & DeepSeek via a local proxy**

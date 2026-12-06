# MCP-Server-demo

A small **Model Context Protocol (MCP) server** written in TypeScript, exposing a mix of
**mock** and **real** tools/resources for AI agents to discover and call.

This project lets a **real agent** (Claude Code, opencode, …) consume the same kind of server over the standard **stdio** transport.

## What is MCP?

MCP is an open standard that lets AI applications connect to external tools, data and services
through one consistent interface — a "USB-C port for AI". A server exposes **tools**
(actions the model can call) and **resources** (read-only data), and an agent discovers and
calls them over **JSON-RPC 2.0**.

**Model-agnostic:** this server only speaks JSON-RPC over stdio. It never knows which model
powers the agent (Claude, GPT, Gemini, a local model…) — the agent chooses its model, the server
just provides capabilities.

## Architecture

```
  AI Agent (Claude Code / opencode / any MCP client)
       │  stdio (JSON-RPC 2.0)
       ▼
  MCP-Server-demo (TypeScript)
        ├── tools:    echo, calculator, random_number (mock)
        │             get_time, get_weather, translate (real)
       └── resources: demo://readme (mock), demo://status (real)
```

## Project structure

```
MCP-Server-demo/
├── src/
│   ├── index.ts       # server bootstrap + stdio transport
│   └── tools.ts       # mock + real tools/resources
├── .mcp.json          # Claude Code config (included, ready to use)
├── opencode.jsonc     # opencode config (included, ready to use)
├── package.json
├── tsconfig.json
└── README.md
```

## Tools & resources

| Type | Name | Description |
|------|------|-------------|
| Tool (mock) | `echo` | Echo back the provided text |
| Tool (mock) | `calculator` | Evaluate a simple arithmetic expression |
| Tool (mock) | `random_number` | Random integer within a range |
| Tool (real) | `get_time` | Current time in a timezone (system clock) |
| Tool (real) | `get_weather` | Current weather via Open-Meteo (no API key) |
| Tool (real) | `translate` | Translate text between any languages via MyMemory with automatic Google fallback (no API key) |
| Resource (mock) | `demo://readme` | Markdown about this server |
| Resource (real) | `demo://status` | Live server status (node, platform, uptime) |

> **`translate` fallback chain:** MyMemory is tried first (documented, no key). It is a
> translation-memory service, so for arbitrary sentences its match score can be low — whenever
> the match is below 70% or its daily quota is exhausted, the tool automatically falls back to
> a free Google translate endpoint (unofficial/undocumented, used only as backup). The result
> always names the provider that produced it.

## Setup

Prerequisites: Node.js ≥ 20.

```bash
npm install
```

## Run

Development (with hot reload via `tsx`):

```bash
npm run dev
```

Production (build then run the compiled output — what the agent configs use):

```bash
npm run build
node dist/index.js
```

> Note: `dist/index.js` is used in the agent configs (not `tsx`) because the plain `node`
> binary is the most portable way to launch a server from different agents, especially on Windows.

## Connecting an agent

The server talks over **stdio**, so any MCP client that can spawn a local command can use it.

### Claude Code

`.mcp.json` is already included in this project. From this folder, run:

```bash
claude
```

Then ask the agent something that needs a tool, e.g. *"What's the weather in Madrid?"* —
it will call `get_weather` and report back.

You can also register it globally:

```bash
claude mcp add mcp-server-demo -- node dist/index.js
```

### opencode

`opencode.jsonc` is already included. From this folder, launch opencode and it connects
automatically. Check the connection:

```bash
opencode mcp list
```

Or add it from any project:

```bash
opencode mcp add mcp-server-demo -- node dist/index.js
```

### Any other MCP client

Most clients accept the same shape (a name → local command mapping). The exact file
name/location differs, but the server definition is identical:

```json
{
  "mcpServers": {
    "mcp-server-demo": {
      "command": "node",
      "args": ["dist/index.js"]
    }
  }
}
```

Point `command`/`args` at this project's `dist/index.js` (or the global install) and it will work,
regardless of which model provider the client is configured to use.

## Manual testing

### Automated smoke test

A scripted client exercises every tool and resource end-to-end over stdio:

```bash
npm run build
npm run smoke
```

### JSON-RPC over stdio

MCP messages are newline-delimited JSON-RPC 2.0. You can drive the server manually:

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node dist/index.js
```

### MCP Inspector

The official inspector is a handy GUI for poking at a server:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Demo script (for the presentation)

1. Run `npm install && npm run build`.
2. Open the `AI-Agents-MCP-demo` web app → **MCP** tab → **Playground** to *show* the protocol
   (initialize, list tools/resources, call tools over HTTP JSON-RPC).
3. Switch to a real agent: run `claude` (or `opencode`) in this folder.
4. Ask: *"What time is it in Tokyo?"* → agent calls `get_time` (real).
5. Ask: *"What's the weather in Madrid?"* → agent calls `get_weather` (real API).
6. Ask: *"Translate 'Good morning' to Japanese"* → agent calls `translate` (real API, MyMemory).
7. Ask it to *"roll a number between 1 and 10"* → agent calls `random_number` (mock).
8. Point out the model-agnostic part: the same server works unchanged with any model/agent.

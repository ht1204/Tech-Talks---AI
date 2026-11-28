# RAG Demo — Tech Talk (Monorepo Edition)

A minimal Retrieval-Augmented Generation (RAG) system built with Node.js, Express, React, and **Ollama** (local LLM). Upload documents, ask questions, and get AI-generated answers grounded in your data.

This is a modernized, monorepo version of the original RAG-MVP demo:

- **npm workspaces** — one `npm install` and one lockfile for the whole repo
- **`@rag-demo/shared-types`** — a single API contract shared by backend and frontend
- **Layered frontend** — the 520-line `App.tsx` is split into an FSD-lite layer architecture (`app → pages → features → entities → shared`)
- **`.env` configuration** — models and RAG tuning are configurable without touching code
- **Lightweight default models** — `nomic-embed-text` (274 MB) + `qwen2.5:1.5b` (986 MB): ~1.3 GB on disk, ~1.5 GB of VRAM, fully offloaded to the GPU
- **Health awareness** — `/api/health` tells you which required models are missing

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        RAG Pipeline                             │
│                                                                 │
│  INGEST (Indexing):                                             │
│  ┌──────────┐   ┌──────────┐   ┌───────────┐   ┌────────────┐ │
│  │  Upload   │──>│  Chunk   │──>│  Embed    │──>│  Vector    │ │
│  │  Document │   │  Text    │   │  (Ollama) │   │  Store     │ │
│  └──────────┘   └──────────┘   └───────────┘   └────────────┘ │
│                                                       │         │
│  QUERY (Retrieval + Generation):                      │         │
│  ┌──────────┐   ┌──────────┐   ┌───────────┐         │         │
│  │  User     │──>│  Embed   │──>│  Cosine   │─────────┘         │
│  │  Question │   │  Query   │   │  Search   │                   │
│  └──────────┘   └──────────┘   └─────┬─────┘                   │
│                                       │                         │
│                        ┌──────────────▼──────────────┐          │
│                        │  Prompt = Question + Top-K  │          │
│                        │  Retrieved Chunks           │          │
│                        └──────────────┬──────────────┘          │
│                                       │                         │
│                              ┌────────▼────────┐                │
│                              │  Ollama LLM     │                │
│                              │  (qwen2.5:1.5b) │                │
│                              └────────┬────────┘                │
│                                       │                         │
│                              ┌────────▼────────┐                │
│                              │  Answer + Sources│               │
│                              └─────────────────┘                │
└─────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Component        | Technology                                    |
|------------------|-----------------------------------------------|
| Monorepo         | npm workspaces (`apps/*`, `packages/*`)      |
| Backend          | Node.js + Express + TypeScript (tsx runtime)  |
| Frontend         | React 18 + Vite + TypeScript (FSD-lite layers)|
| LLM              | Ollama (qwen2.5:1.5b, local)                 |
| Embeddings       | Ollama (nomic-embed-text, 768 dimensions)     |
| Vector Store     | In-memory (cosine similarity)                 |
| File Parsing     | multer + pdf-parse                            |
| Shared Contract  | `@rag-demo/shared-types` workspace package    |

## Project Structure

```
RAG-demo/
├── apps/
│   ├── backend/                     # @rag-demo/backend
│   │   ├── src/
│   │   │   ├── server.ts            # Express API routes
│   │   │   ├── ragEngine.ts         # RAG pipeline orchestrator
│   │   │   ├── ollama.ts            # Ollama client (embeddings + generation + health)
│   │   │   ├── chunker.ts           # Text chunking with overlap
│   │   │   ├── vectorStore.ts       # In-memory vector DB with cosine similarity
│   │   │   ├── config.ts            # .env-backed configuration
│   │   │   ├── types.ts             # Backend types + re-exports of shared contract
│   │   │   └── pdf-parse.d.ts       # Type shim for pdf-parse
│   │   ├── uploads/                 # Temp file uploads (auto-cleaned)
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── frontend/                    # @rag-demo/frontend (layered)
│       ├── src/
│       │   ├── main.tsx             # React entry point
│       │   ├── app/                 # Composition root + global styles
│       │   ├── pages/RagPage/       # Page: composes features, own hooks + header UI
│       │   ├── features/            # upload-document | manage-documents | ask-question
│       │   ├── entities/document/   # Domain types (re-export of shared contract)
│       │   └── shared/              # api client, ui kit, lib, design tokens
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts           # Vite config with API proxy + "@" alias
├── packages/
│   └── shared-types/                # @rag-demo/shared-types (no build step)
├── sample-docs/                     # Sample documents for the demo
├── scripts/
│   └── warmup.mjs                   # Pre-loads Ollama models (absorbs first-run cost)
├── docs/
│   ├── ARCHITECTURE.md              # System + frontend layer deep dive
│   ├── OLLAMA_SETUP.md              # Ollama install, models, resources, tuning
│   └── API.md                       # REST API reference with examples
├── .env / .env.example              # Configuration (gitignored / template)
├── package.json                     # Root workspace scripts
└── README.md
```

## Prerequisites

1. **Node.js** v20.6 or newer (v20 LTS recommended) — needed for `--env-file` support
2. **Ollama** installed and running — see [docs/OLLAMA_SETUP.md](docs/OLLAMA_SETUP.md) for details

### Install Ollama

```bash
# Windows (recommended)
winget install --id Ollama.Ollama

# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh
```

### Pull the models

The default configuration uses the **light tier** (~1.3 GB total):

```bash
ollama pull nomic-embed-text    # Embedding model (274 MB, 768 dims)
ollama pull qwen2.5:1.5b        # Generation model (986 MB)
```

Or simply: `npm run models:pull`

Other tiers are one `.env` edit away — see the [model tier table](docs/OLLAMA_SETUP.md#model-tiers).

## Quick Start

```bash
# 1. Install ALL dependencies (single workspace install)
cd RAG-demo
npm install

# 2. Make sure Ollama is running (Windows: it runs from the tray after install)
ollama serve        # if not already running

# 3. Warm up the models (recommended — see "Performance" below)
npm run models:warm

# 4. Start the app (backend :3001 + frontend :3000)
npm run dev

# 5. Open http://localhost:3000
```

## How It Works (Step by Step)

### 1. Document Ingestion

When you upload a document:

1. **Parse**: Text is extracted (plain text, Markdown or PDF)
2. **Chunk**: Text is split into ~500-character overlapping chunks (`chunker.ts`)
   - Respects paragraph boundaries
   - 50-character overlap preserves context between chunks
3. **Embed**: Each chunk is sent to Ollama's `nomic-embed-text` model, which returns a 768-dimensional vector (`ollama.ts`)
4. **Store**: Chunks + vectors are saved in the in-memory vector store (`vectorStore.ts`)

### 2. Question Answering (RAG)

When you ask a question:

1. **Embed Query**: Your question is converted to a 768-dim vector using the same embedding model
2. **Retrieve**: Cosine similarity is computed against all stored chunk vectors. The top 3 most similar chunks are selected (`vectorStore.ts`)
3. **Augment**: A prompt is built combining your question + the retrieved chunks as context (`ragEngine.ts`)
4. **Generate**: The augmented prompt is sent to Ollama's `qwen2.5:1.5b` model, which generates an answer grounded in the retrieved context
5. **Respond**: The answer + source chunks (with similarity scores) are returned to the UI

## API Endpoints

| Method   | Endpoint              | Description                    |
|----------|-----------------------|--------------------------------|
| `GET`    | `/api/health`         | Health check + Ollama status   |
| `POST`   | `/api/documents`      | Upload a document (file/text)  |
| `GET`    | `/api/documents`      | List all indexed documents     |
| `DELETE` | `/api/documents/:id`  | Remove a document              |
| `POST`   | `/api/query`          | Ask a question (RAG pipeline)  |

Full request/response schemas and more examples (including PowerShell): [docs/API.md](docs/API.md).

### Example: Upload via cURL

```bash
# Upload a file
curl -X POST http://localhost:3001/api/documents \
  -F "file=@sample-docs/rag-overview.txt"

# Upload raw text
curl -X POST http://localhost:3001/api/documents \
  -H "Content-Type: application/json" \
  -d '{"name": "My Notes", "text": "RAG combines retrieval and generation..."}'
```

> On Windows PowerShell, `curl` is an alias for `Invoke-WebRequest` — use `curl.exe` explicitly, or see the PowerShell examples in [docs/API.md](docs/API.md).

### Example: Query via cURL

```bash
curl -X POST http://localhost:3001/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is cosine similarity?"}'
```

## Key Concepts Demonstrated

| Concept                     | Where in Code                          |
|-----------------------------|----------------------------------------|
| Text Chunking (overlap)     | `apps/backend/src/chunker.ts`          |
| Embedding Generation        | `apps/backend/src/ollama.ts`           |
| Cosine Similarity Search    | `apps/backend/src/vectorStore.ts`      |
| RAG Prompt Engineering      | `apps/backend/src/ragEngine.ts`        |
| Full Pipeline Orchestration | `apps/backend/src/ragEngine.ts`        |
| API contract sharing        | `packages/shared-types/src/index.ts`   |
| Layered frontend (FSD-lite) | `apps/frontend/src/*` — see [ARCHITECTURE.md](docs/ARCHITECTURE.md) |

## Demo Script (for Tech Talk)

1. **Before the talk**: start Ollama, then run `npm run models:warm` (absorbs the one-time model load)
2. **Start the app** and show the empty state
3. **Explain the pipeline diagram** shown in the UI
4. **Upload** the 3 sample documents from `sample-docs/`
5. **Ask questions** like:
   - "What is RAG and why is it useful?"
   - "How does cosine similarity work?"
   - "What embedding model does Ollama support?"
   - "Compare ChromaDB and Pinecone"
6. **Show the sources panel** — demonstrate that answers are grounded in the uploaded docs
7. **Walk through the code** — backend files are self-contained and heavily commented; the frontend shows how a monolith component splits into layers
8. **Delete a document** and ask the same question again to show the difference

## Performance

Measured on an i7-12700H / RTX 3070 Ti Laptop (8 GB VRAM) / 64 GB RAM:

| Scenario                              | Latency            |
|---------------------------------------|--------------------|
| Warm RAG query (end-to-end)           | ~1.5–2 s           |
| Warm embedding (per chunk)            | ~50 ms             |
| Prompt processing (3,440 tokens)      | ~0.7 s (~5,100 tok/s) |
| Generation                            | ~120–160 tok/s     |
| **First request per model after Ollama starts** | **~75–80 s (one-time runner + CUDA init)** |
| Model re-load after idle              | ~3–6 s             |

That first-run cost is why `npm run models:warm` exists. Models also **unload automatically after 5 minutes of inactivity**, freeing all VRAM — see [docs/OLLAMA_SETUP.md](docs/OLLAMA_SETUP.md) for keep-alive tuning.

## Environment Variables

Configured in the root `.env` (copy from `.env.example`). All values are optional — sane defaults are compiled into `apps/backend/src/config.ts`.

| Variable           | Default                    | Description               |
|--------------------|----------------------------|---------------------------|
| `PORT`             | `3001`                     | Backend server port       |
| `OLLAMA_URL`       | `http://localhost:11434`   | Ollama API URL            |
| `EMBEDDING_MODEL`  | `nomic-embed-text`         | Ollama embedding model    |
| `GENERATION_MODEL` | `qwen2.5:1.5b`             | Ollama generation model   |
| `CHUNK_SIZE`       | `500`                      | Characters per chunk      |
| `CHUNK_OVERLAP`    | `50`                       | Overlap between chunks    |
| `TOP_K`            | `3`                        | Chunks injected into prompt |
| `MAX_UPLOAD_MB`    | `5`                        | Max upload size           |

## Root Scripts

| Script              | What it does                                          |
|---------------------|-------------------------------------------------------|
| `npm run dev`       | Backend + frontend concurrently                       |
| `npm run dev:backend` / `dev:frontend` | Run one workspace only                 |
| `npm run build`     | Type-check + production build of the frontend         |
| `npm run typecheck` | `tsc --noEmit` in every workspace                     |
| `npm run models:pull` | Pull the default model pair                         |
| `npm run models:warm` | Pre-load models (absorbs first-run cost)            |
| `npm run models:list` | List installed models                               |

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Badge shows "Ollama offline" | Ollama isn't running: `ollama serve` (Windows: launch the Ollama app) |
| Badge shows "missing models" | `ollama pull <model>` for each listed model, or `npm run models:pull` |
| First query takes 1–2 minutes | One-time model load. Run `npm run models:warm` before demoing |
| `Error: listen EADDRINUSE ... :3001` | A stale backend is still running; kill the old `node` process or change `PORT` |
| Pull fails with `no such host` | Transient DNS failure — retry the pull |
| Slow answers on battery / power saving | Use a High performance power plan so GPU clocks ramp up |

## Limitations (MVP)

- **In-memory storage**: Data is lost on server restart. Production would use ChromaDB/Pinecone/pgvector.
- **No streaming**: Answers are returned all at once. Production would stream tokens.
- **No authentication**: Open access to all endpoints.
- **Sequential embedding**: Chunks are embedded one at a time. Production would batch/parallelize.
- **No reranking**: Uses raw cosine similarity. Advanced RAG adds a reranker step for better precision.
- **Legacy dependency**: `multer` 1.x has known advisories (kept for fidelity with the original; upgrade to 2.x is a small API change if you harden this).

## Further Reading

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how everything fits together, including the frontend layer rules
- [docs/OLLAMA_SETUP.md](docs/OLLAMA_SETUP.md) — Ollama installation, model tiers, resource usage and tuning
- [docs/API.md](docs/API.md) — complete REST API reference

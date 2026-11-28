# Architecture

This document explains how the RAG demo is put together: the runtime topology, the backend pipeline, the frontend layer architecture, and the design decisions behind the monorepo layout.

## Runtime Topology

```
┌──────────────┐   /api (proxy)   ┌──────────────┐   HTTP :11434   ┌──────────────────┐
│   Browser    │ ───────────────> │  Vite dev    │ ──────────────> │  Ollama server   │
│ localhost:   │                  │  server      │                 │  (llama-server   │
│     3000     │                  │  :3000       │                 │   runners on GPU)│
└──────────────┘                  └──────┬───────┘                 └──────────────────┘
                                         │ proxy /api → http://localhost:3001
                                  ┌──────▼───────┐
                                  │  Express API │
                                  │  :3001       │
                                  └──────────────┘
```

- In development, the Vite dev server serves the React app on `http://127.0.0.1:3000` and proxies `/api/*` to the Express backend on `http://localhost:3001` (configured in `apps/frontend/vite.config.ts`). This avoids CORS issues in the browser during development.
- The backend talks to Ollama over plain HTTP at `OLLAMA_URL` (default `http://localhost:11434`).
- In production builds, `vite build` emits static files; the backend is not configured to serve them in this MVP.

## Monorepo Layout

The repo uses **npm workspaces**. `npm install` at the root installs everything and creates a single `package-lock.json`.

| Workspace                  | Path                      | Responsibility                                      |
|----------------------------|---------------------------|-----------------------------------------------------|
| `rag-demo` (root)          | `/`                       | Workspace orchestration, shared dev tooling          |
| `@rag-demo/backend`        | `apps/backend`            | Express REST API + RAG pipeline                      |
| `@rag-demo/frontend`       | `apps/frontend`           | React UI (Vite)                                      |
| `@rag-demo/shared-types`   | `packages/shared-types`   | The API contract used by both apps                   |

### Why shared-types has no build step

`packages/shared-types/package.json` points `exports` at `./src/index.ts` directly:

```json
"exports": { ".": "./src/index.ts" }
```

- The backend runs through **tsx**, which loads TypeScript directly.
- The frontend runs through **Vite**, which transpiles any linked workspace package as source code.

Both consumers compile the same `.ts` file, so there is nothing to build or watch, and the contract can never drift out of date. The trade-off: this package cannot be consumed by tooling that requires compiled JS (a `tsc` build would be the first step if that changes).

## Backend

### Module map

| File                | Responsibility                                                        |
|---------------------|-----------------------------------------------------------------------|
| `server.ts`         | Express app: middleware, multer upload handling, routes, startup log |
| `ragEngine.ts`      | Pipeline orchestrator: `ingestDocument`, `queryRAG`, `getStats`       |
| `ollama.ts`         | Ollama HTTP client: `getEmbedding`, `generateText`, `checkOllamaHealth` |
| `chunker.ts`        | Paragraph-respecting text chunking with overlap                       |
| `vectorStore.ts`    | In-memory document/chunk store + cosine similarity search             |
| `config.ts`         | `.env`-backed configuration with defaults                             |
| `types.ts`          | Backend-only types + re-export of the shared contract                 |

Dependency direction is strictly downward — routes → engine → (ollama | chunker | vectorStore) → types/config. No module imports `server.ts`.

### Ingest flow (`POST /api/documents`)

```
file (multipart) ──> multer saves to uploads/ ──> read + parse (txt/md read as UTF-8, pdf via pdf-parse)
                                                        │  temp file deleted
raw text (JSON)  ──────────────────────────────────────┤
                                                        ▼
                                            chunkText (500 chars, 50 overlap)
                                                        │  one chunk at a time
                                                        ▼
                                            getEmbedding (nomic-embed-text, 768 dims)
                                                        ▼
                                            vectorStore.addDocument(doc, chunks)
                                                        ▼
                                            201 { message, document }
```

### Query flow (`POST /api/query`)

```
{ question } ──> getEmbedding(question) ──> vectorStore.searchSimilar(embedding, topK=3)
                                                        │
                     empty store? ──> canned answer      │
                     else          <─────────────────────┘
                                                        ▼
                             prompt = system instruction + [Source N: doc] chunks + question
                                                        ▼
                                        generateText (qwen2.5:1.5b)
                                                        ▼
                              { answer, sources: [{ documentName, chunkContent, similarity }] }
```

The grounding instruction is deliberately strict ("answer based ONLY on the provided context... do not make up information") — the classic anti-hallucination pattern for RAG demos.

### Configuration

All knobs live in `config.ts` and are overridable through the root `.env` (loaded via Node's `--env-file-if-exists`): ports, model names, chunk size/overlap, top-K, upload limit. `checkOllamaHealth()` additionally reports `missingModels` — the configured models that are not pulled — which the frontend surfaces as an amber status badge.

## Frontend (FSD-lite)

The original demo had one 520-line `App.tsx` containing state, layout, styling and API access. This version keeps the **exact same visual output and behavior** but splits it into a reduced Feature-Sliced Design structure:

```
src/
├── main.tsx                          # entry: mounts <App/>
├── app/                              # APPLICATION layer
│   ├── App.tsx                       # composition root (renders the page)
│   └── styles/global.css             # @keyframes spin
├── pages/                            # PAGES layer
│   └── RagPage/
│       ├── index.ts                  #   public API
│       ├── RagPage.tsx               #   layout + feature composition
│       ├── RagPage.styles.ts         #   app shell + grid
│       ├── model/                    #   useHealth, getOllamaStatus
│       └── ui/                       #   RagHeader, PipelineDiagram
├── features/                         # FEATURES layer (user-facing interactions)
│   ├── upload-document/              #   UploadPanel + useUploadDocument
│   ├── manage-documents/             #   DocumentsPanel + useDocuments
│   └── ask-question/                 #   ChatPanel, MessageItem, SourcesList + useChat
├── entities/                         # ENTITIES layer (domain models)
│   └── document/                     #   re-export of the domain contract
└── shared/                           # SHARED layer (reusable infrastructure)
    ├── api/                          #   httpClient (fetchJSON + ApiError), ragApi
    ├── ui/                           #   Button, Card, Input, Textarea, Spinner, StatusBadge, EmptyState
    ├── lib/                          #   format helpers (similarity %, dates, pluralize)
    └── styles/                       #   design tokens (colors, fonts, radius, shadows)
```

### Layer rules

1. **Imports only go downward**: `app → pages → features → entities → shared`. A lower layer must never import from a higher one.
2. **Features never import each other.** Cross-feature coordination happens in the page through props: `RagPage` calls `useDocuments()` and passes `documents`/`onDelete` to `DocumentsPanel`, and passes `load` as `onUploaded` to `UploadPanel` — so uploading refreshes the knowledge base without the two features knowing about each other.
3. **Each slice exposes a public API** (`index.ts`). Other layers import `@/features/upload-document`, never `@/features/upload-document/ui/UploadPanel.tsx`.
4. **Each feature owns its state** in a `model/` hook (`useUploadDocument`, `useChat`) and its markup in `ui/` components. Presentational building blocks that serve multiple features (Button, Card, Spinner...) are promoted to `shared/ui`.
5. **Styling stays inline**, exactly as the original: styles are co-located `*.styles.ts` objects referencing `shared/styles/tokens.ts`. This keeps the project dependency-free (no CSS framework, no CSS-in-JS runtime) and the UI pixel-identical to the original demo.

The `@/` path alias (configured in `vite.config.ts` + `tsconfig.json`) makes layer boundaries visible in every import line.

### Data flow example (asking a question)

```
ChatPanel (ui) ── submit ──> useChat (model) ──> ragApi.query (shared/api)
                                   │                    │
                                   │              fetchJSON → POST /api/query
                                   ▼                    ▼
                        messages state  <────  QueryResult {answer, sources}
                                   │
                     MessageItem + SourcesList render answer + grounded sources
```

## Shared Contract

`packages/shared-types/src/index.ts` defines every request/response shape that crosses the HTTP boundary:

- `DocumentInfo`, `StatsResponse` — document listing
- `QueryRequest`, `QueryResult`, `Source` — Q&A
- `TextUploadRequest`, `UploadResponse` — ingestion
- `HealthResponse`, `OllamaStatus` — health, including `missingModels`
- `ApiErrorBody` — error envelope `{ error: string }`

The backend re-exports these from `apps/backend/src/types.ts`; the frontend consumes them through `@/entities/document` and `@/shared/api`. One change to a shape is instantly a compile error on both sides.

## Design Decisions

| Decision | Rationale | Trade-off |
|----------|-----------|-----------|
| npm workspaces (no Turborepo/Nx) | Zero extra tooling; the repo is small | No caching/task graph (fine at this scale) |
| tsx instead of `tsc` + node | Instant iteration, `--env-file` support, resilient `tsx watch` | No emit step; production hardening would add one |
| shared-types as raw `.ts` | No build/watch step, zero drift | Not consumable by JS-only tooling |
| In-memory vector store | The demo is about the RAG pattern, not infrastructure | Data lost on restart; swap point for ChromaDB/pgvector |
| Inline styles + tokens | Same look as original, no new deps | Not idiomatic for large apps (CSS modules would be next step) |
| `qwen2.5:1.5b` default | 1.5B params fits comfortably in 8 GB VRAM with good grounded-QA quality | Weaker prose than 3B models; one `.env` line to change |
| No ESLint boundary enforcement | Keeps the footprint minimal | Layer rules are documented, not machine-checked |

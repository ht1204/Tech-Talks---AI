# REST API Reference

Base URL (backend, direct): `http://localhost:3001`
Base URL (through the Vite dev-server proxy): `http://localhost:3000` — the `/api/*` prefix is forwarded to the backend.

All bodies are JSON unless noted. All errors use the same envelope:

```json
{ "error": "Human-readable message" }
```

---

## `GET /api/health`

Liveness for the backend, Ollama and the store. No request body.

**200 — always** (the endpoint reports state, it does not fail):

```json
{
  "status": "OK",
  "timestamp": "2026-11-28T05:40:23.096Z",
  "ollama": {
    "healthy": true,
    "models": ["qwen2.5:1.5b", "nomic-embed-text:latest"],
    "missingModels": []
  },
  "store": {
    "documents": 3,
    "chunks": 31
  }
}
```

| Field | Meaning |
|-------|---------|
| `ollama.healthy` | The Ollama server responded to `/api/tags` |
| `ollama.models` | Every model installed locally |
| `ollama.missingModels` | Configured models (`EMBEDDING_MODEL`, `GENERATION_MODEL`) that are **not** pulled — pull them and this empties |
| `store.*` | In-memory index counters (reset on backend restart) |

```bash
curl http://localhost:3001/api/health
```

```powershell
Invoke-RestMethod http://localhost:3001/api/health
```

---

## `POST /api/documents`

Ingests a document: parse → chunk → embed → index. Two request shapes.

**Wait for it:** this endpoint embeds every chunk sequentially. Warm, expect ~50 ms/chunk (~1 s for the sample docs). The first upload after Ollama starts pays the one-time model load (up to ~80 s) — see [OLLAMA_SETUP.md](OLLAMA_SETUP.md#performance-expectations).

### Option A — file upload (`multipart/form-data`)

| Part | Type | Notes |
|------|------|-------|
| `file` | file | `.txt`, `.md` or `.pdf`; max 5 MB (configurable via `MAX_UPLOAD_MB`) |

```bash
curl -X POST http://localhost:3001/api/documents \
  -F "file=@sample-docs/rag-overview.txt"
```

```powershell
Invoke-RestMethod -Method Post http://localhost:3001/api/documents `
  -Form @{ file = Get-Item .\sample-docs\rag-overview.txt }
```

> `-Form` requires PowerShell 6+. In Windows PowerShell 5.1 use `curl.exe` (not the `curl` alias).

### Option B — raw text (`application/json`)

```json
{ "name": "My Notes", "text": "RAG combines retrieval and generation..." }
```

```bash
curl -X POST http://localhost:3001/api/documents \
  -H "Content-Type: application/json" \
  -d '{"name":"My Notes","text":"RAG combines retrieval and generation..."}'
```

```powershell
Invoke-RestMethod -Method Post http://localhost:3001/api/documents `
  -ContentType "application/json" `
  -Body '{"name":"My Notes","text":"RAG combines retrieval and generation..."}'
```

**201 Created:**

```json
{
  "message": "Document \"rag-overview.txt\" ingested successfully",
  "document": {
    "id": "doc_1795844538039_43u6ex",
    "name": "rag-overview.txt",
    "chunksCount": 12,
    "uploadedAt": "2026-11-28T05:42:25.654Z"
  }
}
```

**400 Bad Request** — neither a file nor `name`+`text`, or empty content.
**500** — embedding/parse failures (message includes the cause).

---

## `GET /api/documents`

Lists the indexed documents plus totals.

**200:**

```json
{
  "documentsCount": 3,
  "chunksCount": 31,
  "documents": [
    {
      "id": "doc_1795844538039_43u6ex",
      "name": "rag-overview.txt",
      "chunksCount": 12,
      "uploadedAt": "2026-11-28T05:42:25.654Z"
    }
  ]
}
```

---

## `DELETE /api/documents/:id`

Removes a document and all of its chunks from the index.

- **204 No Content** — deleted
- **404 Not Found** — unknown id

```bash
curl -X DELETE http://localhost:3001/api/documents/doc_1795844538039_43u6ex
```

```powershell
Invoke-RestMethod -Method Delete http://localhost:3001/api/documents/doc_1795844538039_43u6ex
```

---

## `POST /api/query`

Runs the full RAG pipeline: embed question → cosine search top-K → prompt → generate.

**Request:**

```json
{ "question": "What is cosine similarity?", "topK": 3 }
```

| Field | Type | Notes |
|-------|------|-------|
| `question` | string (required) | Non-empty; trimmed |
| `topK` | number (optional) | Chunks retrieved; default `3` (`TOP_K` in `.env`) |

```bash
curl -X POST http://localhost:3001/api/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is cosine similarity?"}'
```

```powershell
Invoke-RestMethod -Method Post http://localhost:3001/api/query `
  -ContentType "application/json" `
  -Body '{"question": "What is cosine similarity?"}'
```

**200:**

```json
{
  "answer": "Cosine similarity is a measure of how similar two vectors are, computed as the cosine of the angle between them...",
  "sources": [
    {
      "documentName": "rag-overview.txt",
      "chunkContent": "Cosine Similarity: A measure of how similar two vectors are...",
      "similarity": 0.843
    }
  ]
}
```

- `sources` is empty and the answer is a canned hint when nothing has been ingested yet.
- `similarity` ranges 0–1 (rounded to 3 decimals); the UI shows it as a percentage.
- **400 Bad Request** — missing/blank `question`.
- **500** — Ollama errors (model missing, server down). The response body includes the underlying message.

**Latency:** ~1.5–2 s warm; the first query after Ollama starts pays the one-time model load (up to ~80 s).

---

## End-to-End Example (PowerShell 6+)

```powershell
$base = "http://localhost:3001"

Invoke-RestMethod -Method Post $base/api/documents -Form @{ file = Get-Item .\sample-docs\rag-overview.txt }
Invoke-RestMethod -Method Post $base/api/documents -Form @{ file = Get-Item .\sample-docs\ollama-guide.txt }
Invoke-RestMethod -Method Post $base/api/documents -Form @{ file = Get-Item .\sample-docs\vector-databases.txt }

(Invoke-RestMethod -Method Post $base/api/query -ContentType "application/json" `
  -Body '{"question":"Compare ChromaDB and Pinecone"}').answer
```

## Type Reference

Every shape above is defined once in `packages/shared-types/src/index.ts` (`DocumentInfo`, `StatsResponse`, `QueryRequest`, `QueryResult`, `Source`, `TextUploadRequest`, `UploadResponse`, `HealthResponse`, `OllamaStatus`, `ApiErrorBody`) and consumed by both the backend and the frontend.

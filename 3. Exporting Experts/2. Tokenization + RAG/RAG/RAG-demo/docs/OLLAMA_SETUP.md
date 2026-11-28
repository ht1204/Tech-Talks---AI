# Ollama Setup & Tuning

Everything about installing, feeding and living with the local LLM runtime for this demo — with a focus on keeping resource usage low on a Windows laptop.

## Installation

### Windows

```powershell
winget install --id Ollama.Ollama
```

Or download `OllamaSetup.exe` from <https://ollama.com/download/windows> and run it. It installs per-user (no admin needed) into `%LOCALAPPDATA%\Programs\Ollama`.

After installation the Ollama app runs from the system tray and the server listens on `http://localhost:11434`. `ollama serve` is only needed if you stopped the tray app.

> The app checks for updates periodically and can auto-update itself between sessions. `winget upgrade --id Ollama.Ollama` does the same explicitly.

### macOS / Linux

```bash
brew install ollama          # macOS
curl -fsSL https://ollama.com/install.sh | sh   # Linux
ollama serve                 # start the service if not auto-started
```

## Verify

```bash
ollama --version
ollama list
curl http://localhost:11434/api/version
```

The app's own health is also visible from the project: `GET /api/health` (or the badge in the UI) reports whether Ollama is reachable **and** whether the two configured models are pulled (`missingModels`).

## Model Tiers

All tiers are switched by editing `EMBEDDING_MODEL` / `GENERATION_MODEL` in the root `.env` and pulling the models. Restart the backend (watch mode reloads `.env` on restart only).

| Tier | Embedding | Generation | Disk | Answer quality |
|------|-----------|------------|------|----------------|
| **Ultra-light** | `all-minilm` (46 MB, 384 dims) | `qwen2.5:0.5b` (~400 MB) | ~0.45 GB | Noticeably weaker; fine for showing the mechanics |
| **Light (default)** | `nomic-embed-text` (274 MB, 768 dims) | `qwen2.5:1.5b` (986 MB, Q4_K_M, 32K ctx) | ~1.3 GB | Good grounded answers; the sweet spot |
| **Original** | `nomic-embed-text` (274 MB) | `llama3.2` (2 GB, 3B) | ~2.3 GB | Best prose; still fits in 8 GB VRAM |

Pull the defaults:

```bash
npm run models:pull          # ollama pull nomic-embed-text && ollama pull qwen2.5:1.5b
```

## Resource Profile (why this setup is light)

- **Idle cost is ~0**: Ollama loads no model until the first request, and **unloads every model after 5 minutes of inactivity** (verified: `ollama ps` shows the models disappear). RAM/VRAM go back to zero.
- **Working set ~1.5 GB of VRAM**: with an 8 GB GPU both models are 100% offloaded to the GPU (`ollama ps` shows `100% GPU`), so system RAM is barely touched.
- **Disk**: ~1.26 GB for the default pair (blobs live in `%USERPROFILE%\.ollama\models`).

## Performance Expectations

Measured on i7-12700H, RTX 3070 Ti Laptop (8 GB), 64 GB RAM, Ollama 0.40.19, models on GPU:

| Scenario | Result |
|----------|--------|
| **First request per model after Ollama starts** | **~75–80 s** (llama-server start + CUDA init; once per Ollama session, not per request) |
| Model re-load after idle timeout | ~3–6 s |
| Warm embedding | ~50 ms per chunk |
| Prompt processing | ~5,100 tok/s (3,440-token prompt in 0.67 s) |
| Token generation | ~120–160 tok/s |
| Warm RAG query, end-to-end | ~1.5–2 s |
| E2E with model re-loads (via Vite proxy) | upload ~8 s, query ~13 s |

### The warm-up habit

The only painful number above is the first-request cost. Absorb it before you need it:

```bash
ollama serve              # if not running
npm run models:warm       # loads both models; prints timings
```

Run this right before a demo and every interaction will be instant.

### Keeping models resident

If you'd rather never pay the reload cost during a session, raise the idle timeout as a **user environment variable**:

```powershell
setx OLLAMA_KEEP_ALIVE -1     # never unload (uses ~1.5 GB VRAM while idle)
```

Other useful knobs (same `setx` mechanism, then restart Ollama):

| Variable | Default | Purpose |
|----------|---------|---------|
| `OLLAMA_KEEP_ALIVE` | `5m` | How long models stay loaded after last use (`-1` = forever) |
| `OLLAMA_MAX_LOADED_MODELS` | auto | Cap simultaneous loaded models (setting `1` forces embed/generate swapping — slower, not recommended here since both fit) |
| `OLLAMA_NUM_PARALLEL` | auto | Parallel requests per model |
| `OLLAMA_HOST` | `127.0.0.1:11434` | Listen address |

## Switching Models at Runtime

1. Edit `.env`:

   ```ini
   EMBEDDING_MODEL=all-minilm
   GENERATION_MODEL=qwen2.5:0.5b
   ```

2. Pull them: `ollama pull all-minilm && ollama pull qwen2.5:0.5b`
3. Restart the backend (Ctrl+C + `npm run dev:backend`) — watch mode picks up `.env` on restart.

The health endpoint and the UI badge immediately reflect the new required models.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `pull model manifest: ... no such host` | Transient DNS failure for `registry.ollama.ai` | Retry the pull; verify `nslookup registry.ollama.ai` resolves |
| Badge: "Ollama offline: Cannot connect..." | Server not running | Start the Ollama app / `ollama serve` |
| Badge: "missing models: ..." | Configured model not pulled | `npm run models:pull` or pull the listed model |
| First query seems hung for 1–2 min | One-time runner + CUDA init | `npm run models:warm` first; check `ollama ps` to watch it load |
| Everything slow, GPU clocks ~200 MHz | Laptop power plan / battery throttling | Plug in / use High performance plan; verify with `nvidia-smi` |
| Generation runs on CPU (`PROCESSOR 100% CPU` in `ollama ps`) | VRAM exhausted or CUDA unavailable | Check `nvidia-smi`; close VRAM-heavy apps; pick a smaller tier |
| `ollama` CLI works but backend can't connect | Different host/port | Set `OLLAMA_URL` in `.env` to match |
| Models keep reloading mid-demo | 5-minute idle timeout hit | `setx OLLAMA_KEEP_ALIVE -1` and restart Ollama |

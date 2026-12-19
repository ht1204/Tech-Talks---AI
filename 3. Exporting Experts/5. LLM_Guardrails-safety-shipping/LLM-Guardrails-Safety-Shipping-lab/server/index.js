// ─────────────────────────────────────────────────────────────────────────
// Express proxy server — keys stay server-side, only status crosses the wire.
// Browser → this proxy → Claude | OpenAI | GLM | DeepSeek | Ollama (local)
// ─────────────────────────────────────────────────────────────────────────

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { providerStatus, PROVIDER_CATALOG } from './llm/catalog.js';
import { callLLM } from './llm/adapter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', async (req, res) => {
  const providers = await providerStatus();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    providers: providers.map((p) => ({ id: p.id, keyConfigured: p.keyConfigured }))
  });
});

app.get('/api/providers', async (req, res) => {
  try {
    res.json(await providerStatus());
  } catch (error) {
    res.status(500).json({ error: { message: error.message, type: 'server_error' } });
  }
});

app.post('/api/llm/complete', async (req, res) => {
  const { provider, model, system, prompt, messages, maxTokens, max_tokens, temperature, disableThinking } = req.body || {};

  if (!provider || !PROVIDER_CATALOG[provider]) {
    return res.status(400).json({
      error: { message: `Missing or unknown "provider". Expected one of: ${Object.keys(PROVIDER_CATALOG).join(', ')}`, type: 'invalid_request' }
    });
  }
  if (!prompt && !messages) {
    return res.status(400).json({ error: { message: 'Missing "prompt" or "messages".', type: 'invalid_request' } });
  }

  try {
    const result = await callLLM({
      provider,
      model,
      system,
      prompt,
      messages,
      maxTokens: maxTokens ?? max_tokens ?? 1600,
      temperature,
      disableThinking: !!disableThinking
    });
    console.log(
      `[llm] ${result.provider}/${result.model} — ${result.usage.outputTokens} out tokens in ${result.latencyMs}ms`
    );
    res.json(result);
  } catch (error) {
    const status = error.status || 500;
    res.status(status).json({
      error: {
        message: error.message || 'LLM request failed',
        type: status === 503 ? 'configuration_error' : status === 502 ? 'api_error' : 'server_error'
      }
    });
  }
});

app.listen(PORT, () => {
  console.log(`\n🛡️  LLM Guardrails Lab proxy listening on http://localhost:${PORT}`);
  providerStatus().then((providers) => {
    providers.forEach((p) => {
      const flag = p.keyConfigured ? '✅ ready' : p.local ? '⚠️  not reachable' : '❌ key missing';
      console.log(`   ${p.name.padEnd(16)} ${flag}  (default: ${p.defaultModel})`);
    });
    console.log('');
  });
});

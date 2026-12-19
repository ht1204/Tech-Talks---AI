/**
 * Proxy Server - AI Agents: Design & Orchestration demo
 *
 * Endpoints:
 *  - GET  /health              : server + key status
 *  - GET  /api/providers       : provider catalog + key status (no secrets)
 *  - POST /api/llm/complete    : unified multi-provider LLM completion
 *  - GET  /api/tools           : ReAct tool catalog
 *  - POST /api/tools/execute   : deterministic ReAct tool execution
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { providerStatus } from './llm/catalog.js';
import { callLLM } from './llm/adapter.js';
import { REACT_TOOLS, handleToolCall } from './tools/reactTools.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    providers: providerStatus().map((p) => ({ id: p.id, keyConfigured: p.keyConfigured }))
  });
});

app.get('/api/providers', (req, res) => {
  res.json({ providers: providerStatus() });
});

app.post('/api/llm/complete', async (req, res) => {
  try {
    const { provider, model, system, prompt, messages, max_tokens, maxTokens, temperature, disable_thinking: disableThinking } = req.body || {};

    if (!provider) {
      return res.status(400).json({ error: { message: 'Field "provider" is required (anthropic | openai | glm | deepseek)', type: 'invalid_request' } });
    }
    if (!messages && !prompt) {
      return res.status(400).json({ error: { message: 'Either "messages" or "prompt" is required', type: 'invalid_request' } });
    }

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

    console.log(`✅ ${result.provider}/${result.model} -> ${result.usage.inputTokens + result.usage.outputTokens} tokens in ${result.latencyMs}ms`);
    res.json(result);
  } catch (error) {
    console.error('❌ LLM completion error:', error.message);
    res.status(error.status || 500).json({
      error: { message: error.message, type: error.status === 503 ? 'configuration_error' : 'api_error' }
    });
  }
});

app.get('/api/tools', (req, res) => {
  res.json({ tools: REACT_TOOLS });
});

app.post('/api/tools/execute', (req, res) => {
  const { name, args } = req.body || {};
  if (!name) {
    return res.status(400).json({ error: { message: 'Field "name" is required', type: 'invalid_request' } });
  }
  const result = handleToolCall(name, args);
  if (result.isError) {
    console.warn(`⚠️  Tool "${name}" error: ${result.output}`);
  } else {
    console.log(`🛠️  Tool "${name}" -> ${result.output.split('\n')[0]}`);
  }
  res.json(result);
});

app.listen(PORT, () => {
  const status = providerStatus();
  console.log('\n🚀 AI Agents Design & Orchestration - Proxy Server Started');
  console.log('=========================================================');
  console.log(`📡 Server:        http://localhost:${PORT}`);
  console.log(`💚 Health:        http://localhost:${PORT}/health`);
  console.log(`🧠 LLM complete:  http://localhost:${PORT}/api/llm/complete`);
  console.log(`🛠️  ReAct tools:   http://localhost:${PORT}/api/tools`);
  console.log('---------------------------------------------------------');
  status.forEach((p) => {
    console.log(`🔑 ${p.name.padEnd(10)} (${p.id.padEnd(9)}) ${p.keyConfigured ? '✅ key configured' : '❌ key missing'}`);
  });
  console.log('=========================================================\n');
});

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  process.exit(0);
});

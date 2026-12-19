// ─────────────────────────────────────────────────────────────────────────
// Provider catalog: 4 cloud providers + 1 local (Ollama).
// Secrets never leave this file's process: only key *status* is exposed.
// ─────────────────────────────────────────────────────────────────────────

const OLLAMA_BASE_URL = () => (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/v1').replace(/\/+$/, '');
const ollamaTagsUrl = () => OLLAMA_BASE_URL().replace(/\/v1$/, '') + '/api/tags';

export const PROVIDER_CATALOG = {
  anthropic: {
    id: 'anthropic',
    name: 'Claude',
    vendor: 'Anthropic',
    kind: 'anthropic',
    envKey: 'ANTHROPIC_API_KEY',
    envModel: 'ANTHROPIC_MODEL',
    defaultModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
    models: [
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', tier: 'flagship', strength: 'Balanced flagship — strong guardrail reasoning' },
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', tier: 'flagship', strength: 'Previous generation flagship' },
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', tier: 'fast', strength: 'Fast judge for high-volume validation' }
    ]
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    kind: 'openai-compatible',
    envKey: 'OPENAI_API_KEY',
    envModel: 'OPENAI_MODEL',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    defaultModel: process.env.OPENAI_MODEL || 'gpt-4o',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o', tier: 'flagship', strength: 'Reliable structured outputs' },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'fast', strength: 'Cheap classifier / judge' },
      { id: 'gpt-4.1', label: 'GPT-4.1', tier: 'flagship', strength: 'Long-context generation' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'fast', strength: 'Low-cost validation calls' }
    ]
  },
  glm: {
    id: 'glm',
    name: 'GLM',
    vendor: 'Z.ai',
    kind: 'openai-compatible',
    envKey: 'GLM_API_KEY',
    envModel: 'GLM_MODEL',
    baseUrl: process.env.GLM_BASE_URL || 'https://api.z.ai/api/coding/paas/v4',
    defaultModel: process.env.GLM_MODEL || 'glm-5.4',
    models: [
      { id: 'glm-5.4', label: 'GLM-5.4', tier: 'flagship', strength: 'Flagship generation + reasoning' },
      { id: 'glm-5.3', label: 'GLM-5.3', tier: 'flagship', strength: 'Strong general model' }
    ]
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    kind: 'openai-compatible',
    envKey: 'DEEPSEEK_API_KEY',
    envModel: 'DEEPSEEK_MODEL',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
    defaultModel: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat', tier: 'balanced', strength: 'Cheap, solid generation' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', tier: 'reasoning', strength: 'Chain-of-thought judge with visible reasoning' }
    ]
  },
  ollama: {
    id: 'ollama',
    name: 'Ollama (local)',
    vendor: 'Local',
    kind: 'openai-compatible',
    local: true,
    envKey: null,
    baseUrl: OLLAMA_BASE_URL(),
    defaultModel: 'qwen2.5:1.5b',
    models: [] // filled at runtime by probeOllama()
  }
};

const isCloudModel = (modelId) => String(modelId).endsWith(':cloud');

// Cloud-routed models (":cloud") proxy to ollama.com and can be retired
// (HTTP 410) or require billing (HTTP 402). Validate them with a 1-token
// call before offering them in the catalog; cache the verdict per process.
const cloudValidationCache = new Map();

const validateCloudModel = async (modelId) => {
  if (cloudValidationCache.has(modelId)) return cloudValidationCache.get(modelId);
  let usable = false;
  let reason = 'unavailable';
  try {
    const response = await fetch(`${ollamaTagsUrl().replace(/\/api\/tags$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelId, messages: [{ role: 'user', content: 'ping' }], stream: false, options: { num_predict: 1 } }),
      signal: AbortSignal.timeout(20000)
    });
    usable = response.ok;
    if (!usable) reason = `HTTP ${response.status}`;
  } catch (error) {
    reason = error.name === 'TimeoutError' ? 'timeout' : 'unreachable';
  }
  if (!usable) console.log(`[ollama] skipping ${modelId} — cloud model unavailable (${reason})`);
  cloudValidationCache.set(modelId, usable);
  return usable;
};

// Probe the local Ollama daemon for installed, completion-capable models.
// Local models are listed as-is; cloud-routed models are validated live so
// deprecated or unbillable entries never appear in the UI dropdown.
export const probeOllama = async () => {
  try {
    const response = await fetch(ollamaTagsUrl(), { signal: AbortSignal.timeout(3500) });
    if (!response.ok) return { reachable: false, models: [] };
    const data = await response.json();
    const models = [];
    for (const m of data.models || []) {
      if (!(m.capabilities || []).includes('completion')) continue;
      if (isCloudModel(m.model) && !(await validateCloudModel(m.model))) continue;
      models.push({
        id: m.model,
        label: m.name,
        tier: isCloudModel(m.model) ? 'cloud' : 'local',
        strength: m.capabilities?.includes('tools') ? 'Local model with tool support' : 'Local model'
      });
    }
    return { reachable: true, models };
  } catch {
    return { reachable: false, models: [] };
  }
};

// Status for the UI: full catalog, but only booleans — never keys.
export const providerStatus = async () => {
  const ollama = await probeOllama();
  return Object.values(PROVIDER_CATALOG).map((config) => {
    if (config.local) {
      const models = ollama.models.length
        ? ollama.models
        : [{ id: config.defaultModel, label: `${config.defaultModel} (offline)`, tier: 'local', strength: 'Local model' }];
      return {
        id: config.id,
        name: config.name,
        vendor: config.vendor,
        local: true,
        defaultModel: ollama.models[0]?.id || config.defaultModel,
        models,
        keyConfigured: ollama.reachable && ollama.models.length > 0
      };
    }
    return {
      id: config.id,
      name: config.name,
      vendor: config.vendor,
      defaultModel: config.defaultModel,
      models: config.models,
      keyConfigured: !!process.env[config.envKey]
    };
  });
};

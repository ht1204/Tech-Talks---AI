// Frontend mirror of the server catalog (fallback when the proxy is down).

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export const API_BASE = env.VITE_API_URL || 'http://localhost:3002';

export const API_ENDPOINTS = {
  providers: `${API_BASE}/api/providers`,
  complete: `${API_BASE}/api/llm/complete`
};

export const MODES = [
  { id: 'mock', icon: '🧪', label: 'Mock', hint: 'Deterministic offline simulation — no key, no network. Ideal for rehearsal.' },
  { id: 'live', icon: '🌐', label: 'Live', hint: 'Real LLM calls through the local proxy server (keys stay server-side).' }
];

export const CUSTOM_MODEL_ID = '__custom__';

export const FALLBACK_PROVIDERS = [
  {
    id: 'anthropic', name: 'Claude', vendor: 'Anthropic', defaultModel: 'claude-sonnet-5-5', keyConfigured: false,
    models: [
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', tier: 'flagship' },
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', tier: 'flagship' },
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', tier: 'fast' }
    ]
  },
  {
    id: 'openai', name: 'OpenAI', vendor: 'OpenAI', defaultModel: 'gpt-4o', keyConfigured: false,
    models: [
      { id: 'gpt-4o', label: 'GPT-4o', tier: 'flagship' },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'fast' },
      { id: 'gpt-4.1', label: 'GPT-4.1', tier: 'flagship' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'fast' }
    ]
  },
  {
    id: 'glm', name: 'GLM', vendor: 'Z.ai', defaultModel: 'glm-5.4', keyConfigured: false,
    models: [
      { id: 'glm-5.4', label: 'GLM-5.4', tier: 'flagship' },
      { id: 'glm-5.3', label: 'GLM-5.3', tier: 'flagship' }
    ]
  },
  {
    id: 'deepseek', name: 'DeepSeek', vendor: 'DeepSeek', defaultModel: 'deepseek-chat', keyConfigured: false,
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat', tier: 'balanced' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', tier: 'reasoning' }
    ]
  },
  {
    id: 'ollama', name: 'Ollama (local)', vendor: 'Local', local: true, defaultModel: 'qwen2.5:1.5b', keyConfigured: false,
    models: [{ id: 'qwen2.5:1.5b', label: 'qwen2.5:1.5b', tier: 'local' }]
  }
];

export const TIER_META = {
  flagship: { label: 'flagship', cls: 'badge-provider' },
  balanced: { label: 'balanced', cls: 'badge-muted' },
  fast: { label: 'fast', cls: 'badge-cyan' },
  reasoning: { label: 'reasoning', cls: 'badge-violet' },
  local: { label: 'local', cls: 'badge-pass' },
  cloud: { label: 'cloud', cls: 'badge-cyan' }
};

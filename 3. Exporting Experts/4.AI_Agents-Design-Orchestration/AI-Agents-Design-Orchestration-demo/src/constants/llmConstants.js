/**
 * LLM Constants
 * Frontend mirror of the server provider catalog + API endpoints.
 */

const env = import.meta.env || {};

export const API_BASE = env.VITE_API_URL || 'http://localhost:3001';

export const API_ENDPOINTS = {
  health: `${API_BASE}/health`,
  providers: `${API_BASE}/api/providers`,
  complete: `${API_BASE}/api/llm/complete`,
  tools: `${API_BASE}/api/tools`,
  toolExecute: `${API_BASE}/api/tools/execute`
};

export const MODES = [
  { id: 'mock', icon: '🧪', label: 'Mock', hint: 'Deterministic simulation - no API key, no network. Perfect for rehearsal.' },
  { id: 'live', icon: '🌐', label: 'Live LLM', hint: 'Real calls through the proxy server to the selected provider.' }
];

export const CUSTOM_MODEL_ID = '__custom__';

export const FALLBACK_PROVIDERS = [
  {
    id: 'anthropic',
    name: 'Claude',
    vendor: 'Anthropic',
    defaultModel: 'claude-sonnet-5-5',
    keyConfigured: false,
    models: [
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', tier: 'flagship' },
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', tier: 'flagship' },
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', tier: 'fast' }
    ]
  },
  {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    defaultModel: 'gpt-4o',
    keyConfigured: false,
    models: [
      { id: 'gpt-4o', label: 'GPT-4o', tier: 'flagship' },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'fast' },
      { id: 'gpt-4.1', label: 'GPT-4.1', tier: 'flagship' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'fast' },
      { id: 'o3-mini', label: 'o3-mini', tier: 'reasoning' }
    ]
  },
  {
    id: 'glm',
    name: 'GLM',
    vendor: 'Z.ai',
    defaultModel: 'glm-5.4',
    keyConfigured: false,
    models: [
      { id: 'glm-5.4', label: 'GLM-5.4', tier: 'flagship' },
      { id: 'glm-5.3', label: 'GLM-5.3', tier: 'flagship' },
      { id: 'glm-4.7', label: 'GLM-4.7', tier: 'flagship' },
      { id: 'glm-4.6', label: 'GLM-4.6', tier: 'flagship' },
      { id: 'glm-4.5-air', label: 'GLM-4.5-Air', tier: 'fast' },
      { id: 'glm-4.5-flash', label: 'GLM-4.5-Flash', tier: 'fast' }
    ]
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    keyConfigured: false,
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek V3 (chat)', tier: 'flagship' },
      { id: 'deepseek-reasoner', label: 'DeepSeek R1 (reasoner)', tier: 'reasoning' }
    ]
  }
];

export const TIER_META = {
  flagship: { label: 'Flagship', color: '#34d399' },
  fast: { label: 'Fast / Cheap', color: '#67e8f9' },
  reasoning: { label: 'Reasoning', color: '#a78bfa' }
};

/**
 * LLM Provider Catalog
 * Static metadata for every provider supported by the proxy server.
 * Secrets are never defined here - only defaults and public metadata.
 */

export const PROVIDER_CATALOG = {
  anthropic: {
    id: 'anthropic',
    name: 'Claude',
    vendor: 'Anthropic',
    kind: 'anthropic',
    envKey: 'ANTHROPIC_API_KEY',
    envModel: 'ANTHROPIC_MODEL',
    // Lazy getters: this module is imported (and evaluated) before
    // dotenv.config() runs in server/index.js, so env values must be read
    // at request time, never at module-load time.
    get defaultModel() { return process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'; },
    models: [
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', tier: 'flagship', strength: 'Recommended - balanced flagship for agent reasoning' },
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', tier: 'flagship', strength: 'Previous generation - still strong for agent reasoning' },
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', tier: 'fast', strength: 'Fast and cheap - routing, classification, simple steps' }
    ]
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    kind: 'openai-compatible',
    envKey: 'OPENAI_API_KEY',
    envModel: 'OPENAI_MODEL',
    get baseUrl() { return process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'; },
    get defaultModel() { return process.env.OPENAI_MODEL || 'gpt-4o'; },
    models: [
      { id: 'gpt-4o', label: 'GPT-4o', tier: 'flagship', strength: 'Strong general-purpose multimodal model' },
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'fast', strength: 'Cheap and quick - fan-out workers and evaluators' },
      { id: 'gpt-4.1', label: 'GPT-4.1', tier: 'flagship', strength: 'Improved instruction following for long workflows' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'fast', strength: 'Efficient worker for parallel branches' },
      { id: 'o3-mini', label: 'o3-mini', tier: 'reasoning', strength: 'Reasoning model - planning and decomposition steps' }
    ]
  },
  glm: {
    id: 'glm',
    name: 'GLM',
    vendor: 'Z.ai',
    kind: 'openai-compatible',
    envKey: 'GLM_API_KEY',
    envModel: 'GLM_MODEL',
    get baseUrl() { return process.env.GLM_BASE_URL || 'https://api.z.ai/api/coding/paas/v4'; },
    get defaultModel() { return process.env.GLM_MODEL || 'glm-5.4'; },
    models: [
      { id: 'glm-5.4', label: 'GLM-5.4', tier: 'flagship', strength: 'Latest flagship - strongest coding and agentic behavior' },
      { id: 'glm-5.3', label: 'GLM-5.3', tier: 'flagship', strength: 'Updated generation - strong coding and agentic behavior' },
      { id: 'glm-4.7', label: 'GLM-4.7', tier: 'flagship', strength: 'Proven flagship - coding and agentic workloads' },
      { id: 'glm-4.6', label: 'GLM-4.6', tier: 'flagship', strength: 'Capable general model' },
      { id: 'glm-4.5-air', label: 'GLM-4.5-Air', tier: 'fast', strength: 'Lightweight - high-volume parallel steps' },
      { id: 'glm-4.5-flash', label: 'GLM-4.5-Flash', tier: 'fast', strength: 'Ultra-cheap - classification and routing' }
    ]
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    kind: 'openai-compatible',
    envKey: 'DEEPSEEK_API_KEY',
    envModel: 'DEEPSEEK_MODEL',
    get baseUrl() { return process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1'; },
    get defaultModel() { return process.env.DEEPSEEK_MODEL || 'deepseek-chat'; },
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek V3 (chat)', tier: 'flagship', strength: 'Very cost-effective general model' },
      { id: 'deepseek-reasoner', label: 'DeepSeek R1 (reasoner)', tier: 'reasoning', strength: 'Shows visible chain-of-thought reasoning traces' }
    ]
  }
};

export const getProviderConfig = (providerId) => {
  const config = PROVIDER_CATALOG[providerId];
  if (!config) {
    throw new Error(`Unknown provider: ${providerId}. Supported: ${Object.keys(PROVIDER_CATALOG).join(', ')}`);
  }
  return config;
};

export const providerStatus = () => Object.values(PROVIDER_CATALOG).map((config) => ({
  id: config.id,
  name: config.name,
  vendor: config.vendor,
  defaultModel: config.defaultModel,
  models: config.models,
  keyConfigured: !!process.env[config.envKey]
}));

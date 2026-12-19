// ─────────────────────────────────────────────────────────────────────────
// Unified LLM adapter: every provider (cloud or local) is normalized into
// { provider, model, text, reasoning, usage, latencyMs }.
// ─────────────────────────────────────────────────────────────────────────

import Anthropic from '@anthropic-ai/sdk';
import { PROVIDER_CATALOG } from './catalog.js';

const REQUEST_TIMEOUT_MS = 120000;

const getProviderConfig = (providerId) => {
  const config = PROVIDER_CATALOG[providerId];
  if (!config) {
    const error = new Error(`Unknown provider "${providerId}". Available: ${Object.keys(PROVIDER_CATALOG).join(', ')}`);
    error.status = 400;
    throw error;
  }
  return config;
};

const estimateTokens = (text) => Math.max(1, Math.ceil((text || '').length / 4));

const buildMessages = ({ prompt, messages }) => {
  if (Array.isArray(messages) && messages.length > 0) {
    return messages.map((m) => ({ role: m.role, content: String(m.content ?? '') }));
  }
  return [{ role: 'user', content: String(prompt ?? '') }];
};

const callAnthropic = async (config, { model, system, messages, maxTokens, temperature }) => {
  const client = new Anthropic({ apiKey: process.env[config.envKey], timeout: REQUEST_TIMEOUT_MS });
  const message = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system: system || undefined,
    ...(temperature != null ? { temperature } : {}),
    messages
  });
  const textBlock = message.content?.find((b) => b.type === 'text');
  const thinkingBlock = message.content?.find((b) => b.type === 'thinking');
  return {
    text: textBlock?.text || '',
    reasoning: thinkingBlock?.thinking || null,
    usage: {
      inputTokens: message.usage?.input_tokens ?? 0,
      outputTokens: message.usage?.output_tokens ?? 0
    }
  };
};

const callOpenAICompatible = async (config, { model, system, messages, maxTokens, temperature, disableThinking }) => {
  const payloadMessages = system ? [{ role: 'system', content: system }, ...messages] : messages;
  // o-series reasoning models require max_completion_tokens and reject temperature
  const isOSeries = config.id === 'openai' && /^o\d/.test(model);
  // DeepSeek-reasoner always reasons — thinking can't be disabled, only budgeted
  const isDeepSeekReasoner = config.id === 'deepseek' && /reasoner/i.test(model);

  const headers = { 'Content-Type': 'application/json' };
  const apiKey = process.env[config.envKey];
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`; // local Ollama needs no key

  const buildBody = (tokenBudget, noThinking) => {
    const body = {
      model,
      ...(isOSeries ? { max_completion_tokens: tokenBudget } : { max_tokens: tokenBudget }),
      ...(temperature != null && !isOSeries ? { temperature } : {}),
      messages: payloadMessages
    };
    // GLM thinking models: reasoning consumes the token budget and can starve
    // the answer entirely (finish_reason=length with empty content). Judges and
    // classifiers don't need reasoning — disable it when the caller says so.
    if (noThinking && config.id === 'glm') body.thinking = { type: 'disabled' };
    return body;
  };

  const request = async (body) => {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    if (!response.ok) {
      let message = `${config.name} request failed (HTTP ${response.status})`;
      try {
        const errorBody = await response.json();
        if (errorBody?.error?.message) message = errorBody.error.message;
      } catch { /* non-JSON error body */ }
      const error = new Error(message);
      error.status = 502;
      throw error;
    }
    return response.json();
  };

  // DeepSeek-reasoner with thinking unavoidable: guarantee reasoning headroom.
  const budget = disableThinking && isDeepSeekReasoner ? Math.max(maxTokens, 1600) : maxTokens;
  let data = await request(buildBody(budget, disableThinking));
  let choice = data.choices?.[0]?.message;
  let finishReason = data.choices?.[0]?.finish_reason;

  // Recovery — thinking starved the answer (empty content, length-capped):
  // retry once with reasoning off (GLM) or a tripled budget (reasoner models).
  if (!choice?.content && (finishReason === 'length' || choice?.reasoning_content)) {
    const retryBudget = config.id === 'glm' ? Math.max(budget, 700) : budget * 3;
    data = await request(buildBody(retryBudget, true));
    choice = data.choices?.[0]?.message;
    finishReason = data.choices?.[0]?.finish_reason;
  }

  return {
    text: choice?.content || '',
    reasoning: choice?.reasoning_content || null, // e.g. DeepSeek-R1 / GLM thinking trace
    finishReason: finishReason || null,
    usage: {
      inputTokens: data.usage?.prompt_tokens ?? estimateTokens(String(system || '') + JSON.stringify(messages)),
      outputTokens: data.usage?.completion_tokens ?? estimateTokens(choice?.content)
    }
  };
};

export const callLLM = async ({ provider, model, system, prompt, messages, maxTokens = 1600, temperature, disableThinking }) => {
  const config = getProviderConfig(provider);
  const selectedModel = model || config.defaultModel;

  if (!config.local && !process.env[config.envKey]) {
    const error = new Error(
      `API key not configured for ${config.name}. Set ${config.envKey} in the .env file and restart the server.`
    );
    error.status = 503;
    throw error;
  }

  const normalizedMessages = buildMessages({ system, prompt, messages });
  const startedAt = Date.now();

  const result = config.kind === 'anthropic'
    ? await callAnthropic(config, { model: selectedModel, system, messages: normalizedMessages, maxTokens, temperature })
    : await callOpenAICompatible(config, { model: selectedModel, system, messages: normalizedMessages, maxTokens, temperature, disableThinking });

  const latencyMs = Date.now() - startedAt;

  if (!result.text) {
    const error = new Error(
      `${config.name} returned an empty response for model ${selectedModel}` +
      (result.finishReason ? ` (finish_reason=${result.finishReason})` : '') + '.'
    );
    error.status = 502;
    throw error;
  }

  return {
    provider: config.id,
    model: selectedModel,
    text: result.text,
    reasoning: result.reasoning,
    usage: result.usage,
    latencyMs
  };
};

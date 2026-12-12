/**
 * LLM Provider Adapter
 * Unified completion interface across Anthropic and OpenAI-compatible APIs
 * (OpenAI, GLM / Z.ai, DeepSeek). Always returns a normalized response:
 * { provider, model, text, reasoning, usage: { inputTokens, outputTokens }, latencyMs }
 */

import Anthropic from '@anthropic-ai/sdk';
import { getProviderConfig } from './catalog.js';

const REQUEST_TIMEOUT_MS = 120000;

const estimateTokens = (text) => Math.max(1, Math.ceil((text || '').length / 4));

const buildMessages = ({ prompt, messages }) => {
  if (Array.isArray(messages) && messages.length > 0) {
    return messages.map((m) => ({ role: m.role, content: String(m.content ?? '') }));
  }
  return [{ role: 'user', content: String(prompt ?? '') }];
};

const callAnthropic = async (config, { model, system, messages, maxTokens, temperature }) => {
  const client = new Anthropic({ apiKey: process.env[config.envKey], timeout: REQUEST_TIMEOUT_MS });

  // Extended-thinking models (e.g. claude-sonnet-5-5) reject the temperature
  // field entirely ("Extra inputs are not permitted"), so it must be omitted
  // unless a caller explicitly provides it.
  const message = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system: system || undefined,
    ...(temperature != null ? { temperature } : {}),
    messages
  });

  const textBlock = message.content?.find((block) => block.type === 'text');
  const thinkingBlock = message.content?.find((block) => block.type === 'thinking');

  return {
    text: textBlock?.text || '',
    reasoning: thinkingBlock?.thinking || null,
    usage: {
      inputTokens: message.usage?.input_tokens ?? 0,
      outputTokens: message.usage?.output_tokens ?? 0
    }
  };
};

const callOpenAICompatible = async (config, { model, system, messages, maxTokens, temperature }) => {
  const payloadMessages = system
    ? [{ role: 'system', content: system }, ...messages]
    : messages;

  // OpenAI o-series reasoning models require max_completion_tokens and
  // reject max_tokens / temperature, so both are sent conditionally.
  const isOSeries = config.id === 'openai' && /^o\d/.test(model);

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env[config.envKey]}`
    },
    body: JSON.stringify({
      model,
      ...(isOSeries ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens }),
      ...(temperature != null ? { temperature } : {}),
      messages: payloadMessages
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.error?.message || JSON.stringify(body);
    } catch {
      detail = await response.text().catch(() => '');
    }
    const error = new Error(`${config.name} API error (${response.status}): ${detail || response.statusText}`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  const choice = data.choices?.[0]?.message;

  return {
    text: choice?.content || '',
    reasoning: choice?.reasoning_content || null,
    usage: {
      inputTokens: data.usage?.prompt_tokens ?? estimateTokens(String(system || '') + JSON.stringify(messages)),
      outputTokens: data.usage?.completion_tokens ?? estimateTokens(choice?.content)
    }
  };
};

export const callLLM = async ({ provider, model, system, prompt, messages, maxTokens = 1600, temperature }) => {
  const config = getProviderConfig(provider);
  const selectedModel = model || config.defaultModel;

  if (!process.env[config.envKey]) {
    const error = new Error(`API key not configured for ${config.name}. Set ${config.envKey} in the .env file and restart the server.`);
    error.status = 503;
    throw error;
  }

  const normalizedMessages = buildMessages({ system, prompt, messages });
  const startedAt = Date.now();

  const result = config.kind === 'anthropic'
    ? await callAnthropic(config, { model: selectedModel, system, messages: normalizedMessages, maxTokens, temperature })
    : await callOpenAICompatible(config, { model: selectedModel, system, messages: normalizedMessages, maxTokens, temperature });

  const latencyMs = Date.now() - startedAt;

  if (!result.text) {
    const error = new Error(`${config.name} returned an empty response for model ${selectedModel}.`);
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

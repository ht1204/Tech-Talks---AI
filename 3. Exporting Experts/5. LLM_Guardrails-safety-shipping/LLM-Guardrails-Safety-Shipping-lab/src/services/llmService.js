// Thin fetch client for the local proxy. Every response is normalized.

import { API_ENDPOINTS } from '../constants/llmConstants.js';

export const fetchProviders = async () => {
  try {
    const response = await fetch(API_ENDPOINTS.providers, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error(`providers failed (HTTP ${response.status})`);
    const data = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null; // callers fall back to the local catalog
  }
};

export const completeLLM = async ({ provider, model, system, prompt, messages, maxTokens = 700, temperature, disableThinking }) => {
  const response = await fetch(API_ENDPOINTS.complete, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, model, system, prompt, messages, maxTokens, temperature, disableThinking })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `LLM request failed (HTTP ${response.status})`);
  }
  return {
    provider: data.provider,
    model: data.model,
    text: data.text,
    reasoning: data.reasoning || null,
    usage: data.usage || { inputTokens: 0, outputTokens: 0 },
    latencyMs: data.latencyMs ?? 0
  };
};

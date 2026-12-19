/**
 * LLM Service
 * Client for the multi-provider proxy server: provider catalog,
 * unified completions and ReAct tool execution.
 */

import { API_ENDPOINTS, FALLBACK_PROVIDERS } from '../constants/llmConstants.js';

export const fetchProviders = async () => {
  try {
    const response = await fetch(API_ENDPOINTS.providers);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data.providers || FALLBACK_PROVIDERS;
  } catch {
    return FALLBACK_PROVIDERS;
  }
};

export const completeLLM = async ({ provider, model, system, prompt, maxTokens = 1600, temperature, disableThinking }) => {
  const response = await fetch(API_ENDPOINTS.complete, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, model, system, prompt, maxTokens, temperature, disableThinking: disableThinking || undefined })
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

export const listTools = async () => {
  try {
    const response = await fetch(API_ENDPOINTS.tools);
    if (!response.ok) return [];
    const data = await response.json();
    return data.tools || [];
  } catch {
    return [];
  }
};

export const executeToolRemote = async (name, args) => {
  const response = await fetch(API_ENDPOINTS.toolExecute, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, args })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Tool execution failed (HTTP ${response.status})`);
  }
  return { tool: data.tool || name, output: data.output, isError: !!data.isError };
};

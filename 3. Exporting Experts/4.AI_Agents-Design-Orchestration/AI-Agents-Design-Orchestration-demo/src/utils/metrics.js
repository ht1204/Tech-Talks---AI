/**
 * Metrics Utilities
 * Aggregation of usage, latency and parallel speedup for runs and simulations.
 */

export const emptyMetrics = () => ({
  llmCalls: 0,
  toolCalls: 0,
  steps: 0,
  inputTokens: 0,
  outputTokens: 0,
  latencyMs: 0,
  sequentialLatencyMs: 0,
  parallelSpeedup: 1
});

export const addUsage = (metrics, usage) => {
  if (!usage) return metrics;
  metrics.inputTokens += usage.inputTokens || 0;
  metrics.outputTokens += usage.outputTokens || 0;
};

export const formatMs = (ms) => {
  if (ms == null) return '-';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
};

export const formatTokens = (n) => {
  if (n == null) return '-';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};

export const estimateTokens = (text) => Math.max(1, Math.ceil(String(text ?? '').length / 4));

// Metrics accumulation for guardrail runs.

export const createMetrics = () => ({
  llmCalls: 0,
  checksRun: 0,
  checksFailed: 0,
  blocked: 0,
  redacted: 0,
  retries: 0,
  hitl: 0,
  escalated: 0,
  inputTokens: 0,
  outputTokens: 0,
  llmTimeMs: 0,
  wallTimeMs: 0
});

export const addUsage = (metrics, usage = {}, latencyMs = 0) => {
  metrics.llmCalls += 1;
  metrics.inputTokens += usage.inputTokens || 0;
  metrics.outputTokens += usage.outputTokens || 0;
  metrics.llmTimeMs += latencyMs || 0;
  return metrics;
};

export const formatMs = (ms) => {
  if (ms == null) return '—';
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
};

export const formatTokens = (tokens) => {
  if (tokens == null) return '—';
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}k`;
  return String(Math.round(tokens));
};

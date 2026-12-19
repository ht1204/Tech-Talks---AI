/**
 * MetricsBar Component
 * Live run metrics: steps, LLM calls, tokens, latency and the active model.
 */

import { formatMs, formatTokens } from '../utils/metrics.js';

const MetricsBar = ({ metrics, mode, provider, model, extraChips = [] }) => {
  if (!metrics) return null;

  const chips = [
    { label: 'Steps', value: metrics.steps },
    { label: 'LLM calls', value: metrics.llmCalls },
    ...(metrics.toolCalls ? [{ label: 'Tool calls', value: metrics.toolCalls }] : []),
    { label: 'Tokens', value: `${formatTokens(metrics.inputTokens)} in / ${formatTokens(metrics.outputTokens)} out` },
    { label: 'LLM time', value: formatMs(metrics.latencyMs) },
    ...(metrics.wallMs ? [{ label: 'Wall time', value: formatMs(metrics.wallMs) }] : []),
    ...(metrics.parallelSpeedup ? [{ label: 'Speedup', value: `${metrics.parallelSpeedup.toFixed(1)}x` }] : []),
    ...extraChips
  ];

  return (
    <div className="metrics-bar">
      <span className="metric-chip">
        <span className="metric-label">Mode</span>
        <span className={`metric-value ${mode === 'live' ? 'text-accent' : 'text-amber'}`}>{mode === 'live' ? '🌐 Live' : '🧪 Mock'}</span>
      </span>
      {provider && (
        <span className="metric-chip">
          <span className="metric-label">Model</span>
          <span className="metric-value">{provider}/{model}</span>
        </span>
      )}
      {chips.map((chip) => (
        <span className="metric-chip" key={chip.label}>
          <span className="metric-label">{chip.label}</span>
          <span className="metric-value">{chip.value}</span>
        </span>
      ))}
    </div>
  );
};

export default MetricsBar;

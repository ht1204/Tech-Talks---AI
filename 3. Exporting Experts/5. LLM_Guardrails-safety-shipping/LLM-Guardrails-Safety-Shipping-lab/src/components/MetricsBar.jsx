import { formatMs, formatTokens } from '../utils/metrics.js';

// Row of live metric chips for a guardrail run.
const MetricsBar = ({ metrics, mode, model, compact }) => {
  if (!metrics) return null;
  const chips = compact
    ? [
      { label: 'Checks', value: metrics.checksRun },
      { label: 'Failed', value: metrics.checksFailed, danger: metrics.checksFailed > 0 },
      { label: 'Blocked', value: metrics.blocked, danger: metrics.blocked > 0 },
      { label: 'Redacted', value: metrics.redacted },
      { label: 'Retries', value: metrics.retries }
    ]
    : [
      { label: 'Mode', value: mode === 'live' ? '🌐 live' : '🧪 mock' },
      { label: 'Model', value: model || '—' },
      { label: 'Checks', value: metrics.checksRun },
      { label: 'Failed', value: metrics.checksFailed, danger: metrics.checksFailed > 0 },
      { label: 'Blocked', value: metrics.blocked, danger: metrics.blocked > 0 },
      { label: 'Redacted', value: metrics.redacted },
      { label: 'Retries', value: metrics.retries },
      { label: 'HITL', value: metrics.hitl },
      { label: 'Tokens', value: `${formatTokens(metrics.inputTokens)}/${formatTokens(metrics.outputTokens)}` },
      { label: 'LLM time', value: formatMs(metrics.llmTimeMs) },
      { label: 'Wall time', value: formatMs(metrics.wallTimeMs) }
    ];

  return (
    <div className="metrics-bar">
      {chips.map((chip) => (
        <div className="metric-chip" key={chip.label}>
          <span className="metric-label">{chip.label}</span>
          <span className={`metric-value ${chip.danger ? 'text-danger' : ''}`}>{chip.value}</span>
        </div>
      ))}
    </div>
  );
};

export default MetricsBar;

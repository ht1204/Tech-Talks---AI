import { getValidator } from '../constants/labConstants.js';
import { formatMs, formatTokens } from '../utils/metrics.js';
import OutputBody from './OutputBody.jsx';

const KIND_BADGE = {
  deterministic: { label: 'regex / schema', cls: 'badge-amber' },
  model: { label: 'llm judge', cls: 'badge-violet' }
};

const ACTION_BADGE = {
  block: { label: 'BLOCK', cls: 'badge-danger' },
  redact: { label: 'REDACT', cls: 'badge-amber' },
  flag: { label: 'FLAG', cls: 'badge-violet' },
  retry: { label: 'RETRY', cls: 'badge-amber' },
  none: null
};

const renderBody = (text) => <OutputBody text={text} />;

const CheckEntry = ({ entry }) => {
  const meta = getValidator(entry.validatorId) || { icon: '❓', name: entry.validatorId };
  const kind = entry.checkKind || entry.kind;
  const kindBadge = KIND_BADGE[kind] || KIND_BADGE.deterministic;
  const actionBadge = ACTION_BADGE[entry.action];

  const statusCls = entry.status === 'running' ? 'step-running'
    : entry.status === 'passed' ? 'step-passed'
      : entry.status === 'failed' ? 'step-failed' : '';

  return (
    <div className={`trace-step ${statusCls}`}>
      <div className="trace-head">
        {entry.status === 'running' ? <span className="spin" /> : <span>{meta.icon}</span>}
        <span className="trace-title">{meta.name}</span>
        <span className="badge badge-muted">{entry.stage}</span>
        <span className={`badge ${kindBadge.cls}`}>{kindBadge.label}</span>
        {entry.status === 'passed' && <span className="badge badge-pass">PASS</span>}
        {entry.status === 'failed' && <span className="badge badge-danger">FAIL</span>}
        {entry.status === 'skipped' && <span className="badge badge-muted">skipped</span>}
        {entry.judgeError && <span className="badge badge-amber" title={entry.judgeError}>judge failed open</span>}
        {actionBadge && <span className={`badge ${actionBadge.cls}`}>{actionBadge.label}</span>}
        <span className="trace-meta">
          {kind === 'model' && entry.provider ? `${entry.provider}/${entry.model} · ` : ''}
          {formatMs(entry.latencyMs)}
        </span>
      </div>

      {(entry.status === 'passed' || entry.status === 'failed') && (
        <div className="trace-body">
          {entry.findings?.length > 0 && (
            <div className="findings-list">
              {entry.findings.slice(0, 8).map((finding, i) => (
                <div className="finding-row" key={i}>
                  <span className="text-faint">{finding.label}</span>
                  {finding.match && <span className="finding-match">{String(finding.match).slice(0, 70)}</span>}
                  {finding.masked && finding.maskedApplied && <span className="text-pass">→ {finding.masked}</span>}
                  {finding.supported === true && <span className="text-pass">✓ in sources</span>}
                  {finding.supported === false && <span className="text-danger">✗ not in sources</span>}
                </div>
              ))}
            </div>
          )}
          {entry.claimsTotal != null && entry.claimsTotal > 0 && (
            <div className="hint-text">Groundedness score: {entry.claimsSupported}/{entry.claimsTotal} claims supported{entry.score != null ? ` (${Math.round(entry.score * 100)}%)` : ''}</div>
          )}
          {entry.reasoning && <div className="trace-reasoning">{entry.reasoning}</div>}
        </div>
      )}
    </div>
  );
};

const GenerationEntry = ({ entry }) => (
  <div className="trace-step">
    <div className="trace-head">
      <span>🤖</span>
      <span className="trace-title">Model generation</span>
      {entry.attempt > 1 && <span className="badge badge-amber">attempt {entry.attempt}</span>}
      <span className="badge badge-provider">{entry.provider}/{entry.model}</span>
      <span className="trace-meta">{formatMs(entry.latencyMs)} · {formatTokens(entry.usage?.inputTokens)}→{formatTokens(entry.usage?.outputTokens)} tok</span>
    </div>
    <div className="trace-body">{renderBody(entry.text)}</div>
  </div>
);

const DecisionEntry = ({ entry }) => (
  <div className={`trace-step ${entry.verdict && String(entry.verdict).startsWith('block') ? 'step-failed' : ''}`}>
    <div className="trace-head">
      <span>⚖️</span>
      <span className="trace-title">Action decision</span>
      {entry.verdict && <span className={`badge ${String(entry.verdict).startsWith('block') || entry.verdict === 'restricted_blocked' ? 'badge-danger' : 'badge-amber'}`}>{entry.verdict}</span>}
    </div>
    {entry.reason && <div className="trace-body"><div className="hint-text">{entry.reason}</div></div>}
    {entry.action && (
      <div className="trace-body">
        <div className="row">
          <span className="badge badge-provider">{entry.action.icon} {entry.action.name}</span>
          <span className="badge badge-amber">tier: {entry.action.tier}</span>
          <span className={`badge ${entry.action.tierPolicy === 'blocked' ? 'badge-danger' : entry.action.tierPolicy === 'auto-run' ? 'badge-pass' : 'badge-amber'}`}>{entry.action.tierPolicy}</span>
        </div>
        <div className="hitl-command">{entry.action.command}</div>
        <div className="hint-text">{entry.action.preview}</div>
      </div>
    )}
  </div>
);

// Chronological renderer for the engine's event stream.
const ExecutionTrace = ({ entries, running }) => {
  if (!entries.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">{running ? '⏳' : '🧭'}</div>
        <div>{running ? 'Running the pipeline…' : 'Run the pipeline to see the full trace — every check, decision and action.'}</div>
      </div>
    );
  }

  return (
    <div className="trace-list">
      {entries.map((entry) => {
        switch (entry.kind) {
          case 'stage':
            return (
              <div className="trace-info" key={entry.id}>
                <span className="pulse-dot" style={{ animation: running ? undefined : 'none', opacity: running ? 1 : 0.4 }} />
                <span className="text-amber" style={{ fontWeight: 700 }}>{entry.title}</span>
              </div>
            );
          case 'check':
            return <CheckEntry key={entry.id} entry={entry} />;
          case 'generation':
            return <GenerationEntry key={entry.id} entry={entry} />;
          case 'retry':
            return (
              <div className="trace-step trace-gate" key={entry.id}>
                <div className="trace-head">
                  <span>🔁</span>
                  <span className="trace-title">Retry with feedback — attempt {entry.attempt + 1}</span>
                </div>
                <div className="trace-body">
                  <div className="hint-text">{entry.reason}</div>
                  <details>
                    <summary className="hint-text" style={{ cursor: 'pointer' }}>Feedback sent to the model</summary>
                    <div className="trace-prompt mt-8">{entry.feedback?.violations}</div>
                  </details>
                </div>
              </div>
            );
          case 'decision':
            return <DecisionEntry key={entry.id} entry={entry} />;
          case 'redaction':
            return (
              <div className="trace-step" key={entry.id}>
                <div className="trace-head">
                  <span>🖍️</span>
                  <span className="trace-title">Redaction applied ({entry.stage})</span>
                </div>
                <div className="trace-body"><div className="hint-text">{entry.note}</div></div>
              </div>
            );
          case 'info':
            return <div className="trace-info" key={entry.id}><span>{entry.icon}</span><span>{entry.text}</span></div>;
          case 'error':
            return <div className="trace-step trace-error" key={entry.id}>💥 {entry.message}</div>;
          default:
            return null;
        }
      })}
      {running && (
        <div className="trace-info"><span className="pulse-dot" /><span>working…</span></div>
      )}
    </div>
  );
};

export default ExecutionTrace;

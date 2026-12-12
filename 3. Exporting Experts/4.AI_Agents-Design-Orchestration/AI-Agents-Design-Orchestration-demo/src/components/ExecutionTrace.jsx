/**
 * ExecutionTrace Component
 * Auditable, chronological trace of a run: step cards (with expandable
 * prompts and reasoning), gates, tool calls, routes, info and errors.
 */

import { useState } from 'react';
import { formatMessage } from '../utils/formatters.js';
import { formatMs, formatTokens } from '../utils/metrics.js';

const StepCard = ({ entry }) => {
  const [showDetail, setShowDetail] = useState(false);
  const isRunning = entry.status === 'running';
  const stateClass = isRunning ? 'step-active' : 'step-done';

  return (
    <div className={`trace-step ${stateClass}`}>
      <div className="trace-step-head">
        <div className="trace-step-title">
          {isRunning ? <span className="pulse-dot" /> : <span>✅</span>}
          {entry.title}
        </div>
        <div className="trace-step-meta">
          {entry.parallel && <span className="badge badge-cyan">⚡ parallel</span>}
          {entry.agent && <span className="badge badge-muted">{entry.agent}</span>}
          <span className="badge badge-provider">{entry.provider === 'simulation' ? 'mock' : entry.provider} · {entry.model}</span>
          {entry.latencyMs != null && <span className="badge badge-muted">{formatMs(entry.latencyMs)}</span>}
          {entry.usage && <span className="badge badge-muted">{formatTokens(entry.usage.inputTokens + entry.usage.outputTokens)} tok</span>}
        </div>
        <button className="trace-detail-toggle" onClick={() => setShowDetail(!showDetail)}>
          {showDetail ? '▲ hide detail' : '▼ show prompt'}
        </button>
      </div>

      {showDetail && (entry.prompt || entry.system || entry.reasoning) && (
        <div className="trace-prompt">
          {entry.reasoning && (
            <div>
              <span className="label">Reasoning trace</span>
              <div className="trace-reasoning mt-8">{entry.reasoning}</div>
            </div>
          )}
          {entry.system && (
            <div>
              <span className="label">System prompt</span>
              <pre className="mono mono-sm mt-8">{entry.system}</pre>
            </div>
          )}
          {entry.prompt && (
            <div>
              <span className="label">User prompt</span>
              <pre className="mono mono-sm mt-8">{entry.prompt}</pre>
            </div>
          )}
        </div>
      )}

      {entry.output && (
        <div className="trace-output">
          <div className="md-body" dangerouslySetInnerHTML={{ __html: formatMessage(entry.output) }} />
        </div>
      )}
    </div>
  );
};

const GateCard = ({ entry }) => {
  const gate = entry.gate;
  return (
    <div className={`trace-gate ${gate.passed ? '' : 'gate-failed'}`}>
      <span>{gate.passed ? '✅' : '🚫'}</span>
      <div>
        <strong>{gate.passed ? 'Gate passed' : 'Gate failed'}</strong> — {gate.label}
        <div className="hint-text mt-8">{gate.detail}</div>
      </div>
    </div>
  );
};

const ToolCard = ({ entry }) => {
  if (entry.kind === 'tool_call') {
    return (
      <div className="trace-info">
        <strong>🛠️ Tool call</strong> — <code className="code-inline">{entry.call.tool}</code>
        <pre className="mono mono-sm mt-8">{JSON.stringify(entry.call.args, null, 2)}</pre>
      </div>
    );
  }
  return (
    <div className="trace-info">
      <strong>👁️ Observation</strong> — <code className="code-inline">{entry.result.tool}</code>
      <pre className={`mono mono-sm mt-8 ${entry.result.isError ? 'text-danger' : ''}`}>{entry.result.output}</pre>
    </div>
  );
};

const RouteCard = ({ entry }) => (
  <div className="trace-info">
    <strong>🔀 Route selected</strong> — <span className="badge badge-violet">{entry.route.label}</span>
    {entry.route.confidence != null && <span className="badge badge-muted">confidence {Number(entry.route.confidence).toFixed(2)}</span>}
    {entry.route.reason && <div className="hint-text mt-8">{entry.route.reason}</div>}
  </div>
);

const ExecutionTrace = ({ entries, status, emptyHint = 'Run a pattern to see its execution trace here.' }) => {
  if (!entries || entries.length === 0) {
    return <div className="empty-state"><div className="empty-icon">🗒️</div>{emptyHint}</div>;
  }

  return (
    <div className="trace-list">
      {entries.map((entry, idx) => {
        switch (entry.kind) {
          case 'step': return <StepCard key={`s-${entry.key}`} entry={entry} />;
          case 'gate': return <GateCard key={`g-${idx}`} entry={entry} />;
          case 'tool_call':
          case 'tool_result': return <ToolCard key={`t-${idx}`} entry={entry} />;
          case 'route': return <RouteCard key={`r-${idx}`} entry={entry} />;
          case 'guardrail': return <div key={`gr-${idx}`} className="trace-gate gate-failed">🛑 <div><strong>Guardrail</strong> — {entry.text}</div></div>;
          case 'error': return <div key={`e-${idx}`} className="trace-gate gate-failed">❌ <div><strong>Error</strong> — {entry.text}</div></div>;
          default: return <div key={`i-${idx}`} className="trace-info">{entry.text}</div>;
        }
      })}
      {status === 'running' && (
        <div className="trace-info"><span className="spin">⏳</span> Working…</div>
      )}
    </div>
  );
};

export default ExecutionTrace;

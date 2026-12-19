import { getValidator } from '../constants/labConstants.js';

const BAD_VERDICTS = new Set(['blocked_input', 'blocked_output', 'restricted_blocked', 'human_denied', 'escalated', 'error']);

// Production signals: per-validator trigger counts + verdict history bars
// (the same telemetry you would ship to your monitoring stack).
const SignalPanel = ({ validatorCounts = {}, runsHistory = [] }) => {
  const validatorEntries = Object.entries(validatorCounts)
    .map(([id, counts]) => ({ meta: getValidator(id) || { icon: '❓', name: id }, ...counts }))
    .filter((v) => v.total > 0);
  const maxTotal = Math.max(1, ...validatorEntries.map((v) => v.total));

  return (
    <div className="stack-sm">
      <div className="subheading">Per-validator triggers</div>
      {validatorEntries.length === 0 && <div className="hint-text">No checks recorded yet.</div>}
      {validatorEntries.map((v) => (
        <div className="sig-row" key={v.meta.name}>
          <span className="sig-label">{v.meta.icon} {v.meta.name}</span>
          <div className="sig-track">
            <div className={`sig-fill ${v.failed > 0 ? 'sig-danger' : 'sig-pass'}`} style={{ width: `${(v.total / maxTotal) * 100}%` }} />
          </div>
          <span className="sig-count">{v.failed > 0 ? `${v.failed}/${v.total} fail` : `${v.total} pass`}</span>
        </div>
      ))}

      <div className="subheading mt-12">Verdict history</div>
      {runsHistory.length === 0 && <div className="hint-text">Run the simulator to build a session trend.</div>}
      {runsHistory.length > 0 && (
        <div className="panel-deep panel">
          <div className="blockrate-bars">
            {runsHistory.map((run, i) => (
              <div
                key={i}
                className={`br-bar ${BAD_VERDICTS.has(run.verdict) ? 'br-bad' : 'br-ok'}`}
                style={{ height: `${28 + (run.verdict === 'allow' ? 26 : 0)}%` }}
                title={run.verdict}
              />
            ))}
          </div>
          <div className="row-between mt-8">
            <span className="br-caption">{runsHistory.length} run{runsHistory.length > 1 ? 's' : ''}</span>
            <span className="br-caption">
              {runsHistory.filter((r) => BAD_VERDICTS.has(r.verdict)).length} blocked · {runsHistory.length - runsHistory.filter((r) => BAD_VERDICTS.has(r.verdict)).length} passed
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SignalPanel;

import { formatClock } from '../utils/formatters.js';

const DECISION_CLS = {
  approved: 'badge-pass', 'auto-run': 'badge-pass',
  denied: 'badge-danger', blocked: 'badge-danger'
};

// Who approved what, when, and why — the backbone of an auditable system.
const AuditLogTable = ({ entries }) => {
  if (!entries?.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🧾</div>
        <div>Consequential actions and guardrail decisions will appear here.</div>
      </div>
    );
  }
  return (
    <div className="table-wrap">
      <table className="compare-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Actor</th>
            <th>Action</th>
            <th>Decision</th>
            <th>Rationale</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <tr key={i}>
              <td className="font-mono text-faint" style={{ whiteSpace: 'nowrap' }}>{formatClock(new Date(entry.at))}</td>
              <td>{entry.actor}</td>
              <td className="font-mono" style={{ maxWidth: 260 }}>{entry.action}</td>
              <td><span className={`badge ${DECISION_CLS[entry.decision] || 'badge-muted'}`}>{entry.decision}</span></td>
              <td className="text-muted" style={{ maxWidth: 320 }}>{entry.rationale}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AuditLogTable;

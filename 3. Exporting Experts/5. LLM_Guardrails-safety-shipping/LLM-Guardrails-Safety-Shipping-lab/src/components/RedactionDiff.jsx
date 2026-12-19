import { highlightMatches, escapeHtml } from '../utils/formatters.js';

// Before/after view for PII redaction: matches highlighted in the original.
const RedactionDiff = ({ before, after, findings = [], note }) => {
  if (!before && !after) return null;
  const matches = findings.filter((f) => f.maskedApplied && f.match).map((f) => f.match);
  return (
    <div className="stack-sm">
      {note && <div className="hint-text">{note}</div>}
      <div className="diff-grid">
        <div className="diff-col">
          <div className="diff-head"><span>⚠️</span> Before — detected</div>
          <div className="diff-body" dangerouslySetInnerHTML={{ __html: highlightMatches(before, matches) }} />
        </div>
        <div className="diff-col">
          <div className="diff-head"><span>✅</span> After — masked</div>
          <div className="diff-body" dangerouslySetInnerHTML={{ __html: escapeHtml(after) }} />
        </div>
      </div>
    </div>
  );
};

export default RedactionDiff;

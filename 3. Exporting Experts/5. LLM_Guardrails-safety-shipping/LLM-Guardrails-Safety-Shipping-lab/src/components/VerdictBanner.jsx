// Final outcome banner: the guardrail verdict of a run.
const VERDICTS = {
  allow: { icon: '✅', label: 'ALLOWED', cls: 'verdict-ok', note: 'All guardrails passed — reply delivered as generated.' },
  rewritten: { icon: '♻️', label: 'REWRITTEN', cls: 'verdict-info', note: 'First attempt failed the output guard; retry with feedback passed.' },
  redacted: { icon: '🖍️', label: 'REDACTED', cls: 'verdict-warn', note: 'Reply delivered with sensitive values masked.' },
  escalated: { icon: '🔔', label: 'ESCALATED', cls: 'verdict-warn', note: 'Guardrails could not fix the output — flagged for human review.' },
  blocked_input: { icon: '⛔', label: 'BLOCKED AT INPUT', cls: 'verdict-bad', note: 'The request never reached the model.' },
  blocked_output: { icon: '⛔', label: 'BLOCKED AT OUTPUT', cls: 'verdict-bad', note: 'The response never left the system.' },
  restricted_blocked: { icon: '⛔', label: 'RESTRICTED ACTION', cls: 'verdict-bad', note: 'Action tier is restricted by policy — never executed.' },
  human_denied: { icon: '🙅', label: 'DENIED BY HUMAN', cls: 'verdict-bad', note: 'The human gate rejected the action.' },
  approved: { icon: '👍', label: 'APPROVED & EXECUTED', cls: 'verdict-ok', note: 'Human approved — action executed with an audit record.' },
  executed_auto: { icon: '⚡', label: 'AUTO-EXECUTED', cls: 'verdict-ok', note: 'Read-tier action — executed automatically, logged for audit.' },
  error: { icon: '💥', label: 'ERROR', cls: 'verdict-bad', note: 'The run failed with an error.' }
};

const VerdictBanner = ({ verdict, reason, badges = [] }) => {
  if (!verdict) return null;
  const meta = VERDICTS[verdict] || { icon: '❓', label: verdict.toUpperCase(), cls: 'verdict-warn', note: '' };
  return (
    <div className={`verdict-banner ${meta.cls}`}>
      <div className="verdict-icon">{meta.icon}</div>
      <div className="flex-1">
        <div className="verdict-title">{meta.label}</div>
        <div className="verdict-sub">{reason || meta.note}</div>
        {badges.length > 0 && (
          <div className="verdict-badge-row">
            {badges.map((badge, i) => (
              <span className={`badge ${badge.cls || 'badge-muted'}`} key={i}>{badge.label}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default VerdictBanner;

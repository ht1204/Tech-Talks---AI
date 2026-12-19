import { useState } from 'react';

// Human-in-the-loop approval gate: approve / deny / edit the exact command.
const HitlPanel = ({ action, onAnswer, disabled }) => {
  const [feedback, setFeedback] = useState('');
  const [editedCommand, setEditedCommand] = useState('');
  const [editing, setEditing] = useState(false);

  if (!action) return null;

  const answer = (approved) => {
    onAnswer({
      approved,
      feedback: feedback.trim() || null,
      editedCommand: approved && editing && editedCommand.trim() ? editedCommand.trim() : null
    });
    setFeedback('');
    setEditedCommand('');
    setEditing(false);
  };

  const tierCls = action.tier === 'payment' || action.tier === 'external' ? 'badge-danger' : 'badge-amber';

  return (
    <div className="hitl-panel">
      <div className="row-between mb-8">
        <div className="row">
          <span style={{ fontSize: 20 }}>{action.icon}</span>
          <strong>Human approval required</strong>
          <span className={`badge ${tierCls}`}>{action.tier} tier</span>
        </div>
        <span className="badge badge-amber">irreversible action</span>
      </div>

      <div className="convo-body text-muted mb-8" style={{ fontSize: 13 }}>{action.rationale}</div>

      <div className="hitl-command">{editing ? '' : action.command}</div>
      {editing && (
        <textarea
          className="textarea textarea-mono mt-8"
          rows={3}
          value={editedCommand}
          placeholder={action.command}
          onChange={(e) => setEditedCommand(e.target.value)}
        />
      )}

      <div className="hint-text mt-8">Dry-run preview: {action.preview}</div>

      <div className="row mt-12">
        <button className="btn btn-pass" disabled={disabled} onClick={() => answer(true)}>✅ Approve &amp; execute</button>
        <button className="btn btn-danger" disabled={disabled} onClick={() => answer(false)}>⛔ Deny</button>
        {!editing && (
          <button className="btn btn-ghost" disabled={disabled} onClick={() => { setEditing(true); setEditedCommand(action.command); }}>✏️ Edit command</button>
        )}
        {editing && (
          <button className="btn btn-ghost" disabled={disabled} onClick={() => { setEditing(false); setEditedCommand(''); }}>Cancel edit</button>
        )}
      </div>

      <div className="field mt-12">
        <label className="label">Decision note (goes to the audit log)</label>
        <input
          className="input"
          value={feedback}
          placeholder="Why are you approving or denying?"
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>
    </div>
  );
};

export default HitlPanel;

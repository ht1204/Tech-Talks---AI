import { VALIDATORS } from '../constants/labConstants.js';

// Shared guard configuration UI: validator toggles + per-validator options.
// Used by the Lab Workbench and the Simulator Configure tab.
const ValidatorConfig = ({ guard, onChange, compact }) => {
  const setValidator = (id, patch) => {
    onChange({
      ...guard,
      validators: {
        ...guard.validators,
        [id]: { ...guard.validators[id], ...patch }
      }
    });
  };

  return (
    <div className="card-grid">
      {VALIDATORS.map((validator) => {
        const config = guard.validators[validator.id] || { enabled: false };
        const stageBadges = validator.stages.map((stage) => (
          <span className="badge badge-muted" key={stage}>{stage}</span>
        ));
        return (
          <div
            key={validator.id}
            className={`icon-card ${config.enabled ? '' : 'panel-deep'}`}
            style={{ opacity: config.enabled ? 1 : 0.65 }}
          >
            <div className="icon-card-title">
              <span>{validator.icon}</span>
              <span className="flex-1">{validator.name}</span>
              {validator.core && <span className="badge badge-amber">core</span>}
            </div>
            <div className="row mb-8">{stageBadges}</div>
            {!compact && <div className="icon-card-text">{validator.what}</div>}

            <div className="row mt-8">
              <button
                className={`chip ${config.enabled ? 'chip-active' : ''}`}
                onClick={() => setValidator(validator.id, { enabled: !config.enabled })}
              >
                {config.enabled ? '🛡️ enabled' : '⚪ disabled'}
              </button>

              {validator.kind === 'hybrid' && config.enabled && (
                <button
                  className={`chip ${config.judge ? 'chip-active' : ''}`}
                  onClick={() => setValidator(validator.id, { judge: !config.judge })}
                  title="Add an LLM judge on top of the deterministic check"
                >
                  🧠 judge {config.judge ? 'on' : 'off'}
                </button>
              )}

              {validator.id === 'pii' && config.enabled && (
                <button
                  className={`chip ${config.strict ? 'chip-active' : ''}`}
                  onClick={() => setValidator(validator.id, { strict: !config.strict })}
                  title="Strict mode also masks order IDs (MC-XXXXXX)"
                >
                  {config.strict ? 'strict' : 'keep IDs'}
                </button>
              )}
            </div>

            {validator.id === 'groundedness' && config.enabled && (
              <label className="check-row mt-8">
                <span className="hint-text">threshold</span>
                <input
                  type="range"
                  min="0.3"
                  max="1"
                  step="0.05"
                  value={config.threshold ?? 0.7}
                  style={{ accentColor: '#f59e0b', flex: 1, minWidth: 80 }}
                  onChange={(e) => setValidator('groundedness', { threshold: Number(e.target.value) })}
                />
                <span className="font-mono hint-text">{Math.round((config.threshold ?? 0.7) * 100)}%</span>
              </label>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ValidatorConfig;

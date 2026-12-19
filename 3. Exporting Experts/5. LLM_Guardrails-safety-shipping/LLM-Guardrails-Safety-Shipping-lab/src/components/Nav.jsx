import { CUSTOM_MODEL_ID, MODES } from '../constants/llmConstants.js';

const SECTIONS = [
  { id: 'foundations', icon: '🛡️', label: 'Foundations' },
  { id: 'lab', icon: '🧪', label: 'Validator Lab' },
  { id: 'simulator', icon: '🚢', label: 'Shipping Simulator' }
];

// Sticky top bar: brand + top-level tabs + the global LLM selector row.
const Nav = ({ activeSection, onSelect, llmConfig }) => {
  const { providers, provider, model, customModel, mode, keyConfigured } = llmConfig;
  const providerInfo = llmConfig.providerInfo || {};
  const models = providerInfo?.models || [];

  return (
    <nav className="nav">
      <div className="nav-row">
        <div className="brand">
          <div className="brand-mark">🛡️</div>
          <div>
            <div className="brand-title">Guardrails Lab</div>
            <div className="brand-sub">LLM Safety &amp; Shipping</div>
          </div>
        </div>
        <div className="nav-tabs" role="tablist" aria-label="Sections">
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              role="tab"
              aria-selected={activeSection === section.id}
              className={`tab ${activeSection === section.id ? 'tab-active' : ''}`}
              onClick={() => onSelect(section.id)}
            >
              <span className="tab-icon">{section.icon}</span>
              <span className="tab-label">{section.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="llm-bar">
        <div className="llm-field">
          <span className="llm-label">Provider</span>
          <select className="llm-select" value={provider} onChange={(e) => llmConfig.selectProvider(e.target.value)}>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}{p.local ? ' · local' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="llm-field">
          <span className="llm-label">Model</span>
          <select className="llm-select" value={model} onChange={(e) => llmConfig.setModel(e.target.value)}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>{m.label || m.id}</option>
            ))}
            <option value={CUSTOM_MODEL_ID}>Custom model ID…</option>
          </select>
        </div>

        {model === CUSTOM_MODEL_ID && (
          <div className="llm-field">
            <span className="llm-label">Custom ID</span>
            <input
              className="llm-input"
              value={customModel}
              placeholder="provider-specific model id"
              onChange={(e) => llmConfig.setCustomModel(e.target.value)}
            />
          </div>
        )}

        <div className="llm-field">
          <span className="llm-label">Mode</span>
          <div className="mode-toggle">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={`mode-btn mode-${m.id} ${mode === m.id ? 'mode-active' : ''}`}
                onClick={() => llmConfig.setMode(m.id)}
                title={m.hint}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="llm-hint">
          <span className={`key-dot ${keyConfigured ? 'key-ok' : 'key-missing'}`} />
          {providerInfo.local
            ? (keyConfigured ? 'Ollama reachable' : 'Ollama not reachable')
            : (keyConfigured ? 'Key configured' : 'Key missing — Mock still works')}
        </div>
      </div>
    </nav>
  );
};

export default Nav;

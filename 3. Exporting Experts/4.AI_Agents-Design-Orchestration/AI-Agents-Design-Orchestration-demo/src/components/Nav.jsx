/**
 * Nav Component
 * Brand, top-level section navigation and the global LLM selector bar
 * (provider, model, custom model ID, Mock/Live mode).
 */

import { MODES, CUSTOM_MODEL_ID } from '../constants/llmConstants.js';

const SECTIONS = [
  { id: 'foundations', icon: '🧭', label: 'Foundations' },
  { id: 'patterns', icon: '🧩', label: 'Design Patterns' },
  { id: 'orchestration', icon: '🎼', label: 'Orchestration' }
];

const Nav = ({ activeSection, onSelect, llmConfig }) => {
  const { provider, model, customModel, mode, providers, providerInfo, keyConfigured } = llmConfig;
  const models = providerInfo?.models || [];
  const modeInfo = MODES.find((m) => m.id === mode);

  return (
    <nav className="nav">
      <div className="nav-row">
        <div className="nav-brand">
          <span className="nav-brand-icon">🤖</span>
          <span>
            AI Agents: Design &amp; Orchestration
            <small>Design patterns &amp; multi-agent coordination - live demo</small>
          </span>
        </div>
        <div className="nav-tabs" role="tablist">
          {SECTIONS.map((section) => {
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                className={`nav-tab ${isActive ? 'tab-active' : ''}`}
                onClick={() => onSelect(section.id)}
                role="tab"
                aria-selected={isActive}
              >
                <span className="tab-icon">{section.icon}</span>
                <span className="tab-label">{section.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="llm-bar">
        <span className="llm-bar-label">🧠 LLM</span>
        <div className="llm-bar-group">
          <select
            className="llm-select"
            value={provider}
            onChange={(e) => llmConfig.selectProvider(e.target.value)}
            aria-label="LLM provider"
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.vendor})
              </option>
            ))}
          </select>

          <select
            className="llm-select"
            value={model}
            onChange={(e) => llmConfig.setModel(e.target.value)}
            aria-label="Model"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
            <option value={CUSTOM_MODEL_ID}>Custom model ID…</option>
          </select>

          {model === CUSTOM_MODEL_ID && (
            <input
              className="llm-input"
              value={customModel}
              onChange={(e) => llmConfig.setCustomModel(e.target.value)}
              placeholder="e.g. glm-5.4-air"
              aria-label="Custom model ID"
            />
          )}

          <div className="mode-toggle" role="group" aria-label="Execution mode">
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

        <span className="llm-hint">
          <span className={`key-dot ${keyConfigured ? 'key-ok' : 'key-missing'}`} />
          {mode === 'live'
            ? (keyConfigured ? `${providerInfo?.name} key configured` : `${providerInfo?.name} key missing - add it to .env`)
            : modeInfo?.hint}
        </span>
      </div>
    </nav>
  );
};

export default Nav;

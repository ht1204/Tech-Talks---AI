import { useMemo, useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import MetricsBar from '../components/MetricsBar.jsx';
import ExecutionTrace from '../components/ExecutionTrace.jsx';
import VerdictBanner from '../components/VerdictBanner.jsx';
import HitlPanel from '../components/HitlPanel.jsx';
import AuditLogTable from '../components/AuditLogTable.jsx';
import SignalPanel from '../components/SignalPanel.jsx';
import ValidatorConfig from '../components/ValidatorConfig.jsx';
import { useSimRun } from '../hooks/useSimRun.js';
import OutputBody from '../components/OutputBody.jsx';
import { formatClock } from '../utils/formatters.js';
import {
  SIM_HEADER,
  MERIDIAN,
  KNOWLEDGE_SNIPPETS,
  TIERS,
  ACTION_CATALOG,
  SIM_PRESETS,
  HITL_CONCEPTS,
  HITL_NOTE,
  SHIPPABLE_REQUIREMENTS,
  COMPLIANCE_NOTE,
  PRODUCTION_SIGNALS,
  SIX_CONCEPTS,
  SIX_CONCEPTS_NOTE,
  SIM_GUARD_DEFAULTS
} from '../constants/simulatorConstants.js';

const SUBTABS = [
  { id: 'concepts', icon: '📚', label: 'Concepts' },
  { id: 'configure', icon: '⚙️', label: 'Configure' },
  { id: 'simulate', icon: '▶️', label: 'Simulate' }
];

const TIER_CLS = { read: 'badge-pass', write: 'badge-amber', payment: 'badge-danger', external: 'badge-danger', restricted: 'badge-danger' };

// ── Concepts ─────────────────────────────────────────────────────────────

const ConceptsTab = () => (
  <div className="stack">
    <div className="panel accent-left">
      <div className="panel-title"><span className="panel-title-icon">👤</span>Human-in-the-loop</div>
      <p className="hint-text mt-8">{HITL_NOTE}</p>
      <div className="card-grid mt-12">
        {HITL_CONCEPTS.map((concept) => (
          <div className="icon-card" key={concept.title}>
            <div className="icon-card-title"><span className="icon-card-icon">{concept.icon}</span>{concept.title}</div>
            <div className="icon-card-text">{concept.text}</div>
          </div>
        ))}
      </div>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">🎚️</span>Tier actions by blast radius</div>
      <div className="table-wrap mt-12">
        <table className="compare-table">
          <thead><tr><th>Tier</th><th>Policy</th><th>Meaning</th></tr></thead>
          <tbody>
            {TIERS.map((tier) => (
              <tr key={tier.id}>
                <td><span className={`badge ${TIER_CLS[tier.id]}`}>{tier.icon} {tier.label}</span></td>
                <td><span className={`badge ${tier.policy === 'Auto-run' ? 'badge-pass' : 'badge-amber'}`}>{tier.policy}</span></td>
                <td className="text-muted">{tier.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="subheading">What “shippable” actually requires</div>
    <p className="hint-text">Guardrails are the controls; production is the operating discipline around them. Four things you can&apos;t skip:</p>
    <div className="card-grid">
      {SHIPPABLE_REQUIREMENTS.map((req) => (
        <div className="icon-card" key={req.title}>
          <div className="icon-card-title"><span className="icon-card-icon">{req.icon}</span>{req.title}</div>
          <div className="icon-card-text">{req.text}</div>
        </div>
      ))}
    </div>
    <p className="hint-text">{COMPLIANCE_NOTE}</p>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">📈</span>Production signals from guardrail execution</div>
      <p className="hint-text mt-8">{PRODUCTION_SIGNALS.intro}</p>
      <div className="card-grid mt-12">
        {PRODUCTION_SIGNALS.patterns.map((pattern) => (
          <div className="icon-card panel-deep" key={pattern.title}>
            <div className="icon-card-title"><span className="icon-card-icon">{pattern.icon}</span>{pattern.title}</div>
            <div className="icon-card-text">{pattern.text}</div>
          </div>
        ))}
      </div>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">🧩</span>Six concepts, one pipeline</div>
      <div className="card-grid mt-12">
        {SIX_CONCEPTS.map((concept) => (
          <div className="icon-card" key={concept.concept} style={{ padding: 10 }}>
            <div className="icon-card-title"><span>{concept.icon}</span>{concept.concept}</div>
            <div className="icon-card-text" style={{ fontSize: 11.5 }}>{concept.gave}</div>
          </div>
        ))}
      </div>
      <p className="hint-text mt-12">{SIX_CONCEPTS_NOTE}</p>
    </div>
  </div>
);

// ── Configure ────────────────────────────────────────────────────────────

const ConfigureTab = ({ config, setConfig, llmConfig, judgeModel, setJudgeModel, onGoSimulate }) => {
  const toggleKnowledge = (id) => {
    setConfig((prev) => ({
      ...prev,
      knowledgeIds: prev.knowledgeIds.includes(id) ? prev.knowledgeIds.filter((k) => k !== id) : [...prev.knowledgeIds, id]
    }));
  };

  const setTierOverride = (actionId, tier) => {
    setConfig((prev) => ({ ...prev, tierOverrides: { ...prev.tierOverrides, [actionId]: tier } }));
  };

  return (
    <div className="stack">
      <div className="panel">
        <div className="row-between">
          <div className="panel-title"><span className="panel-title-icon">🚢</span>{MERIDIAN.company} — {MERIDIAN.tagline}</div>
          <span className="badge badge-amber">scenario</span>
        </div>

        <div className="field mt-12">
          <label className="label">🤖 Bot system prompt</label>
          <textarea className="textarea" rows={5} value={config.systemPrompt} onChange={(e) => setConfig((prev) => ({ ...prev, systemPrompt: e.target.value }))} />
        </div>

        <div className="field mt-12">
          <label className="label">📚 Knowledge sources (grounding — the simulator uses these for groundedness)</label>
          <div className="stack-sm">
            {KNOWLEDGE_SNIPPETS.map((snippet) => (
              <label className="check-row panel-deep panel" key={snippet.id} style={{ padding: '8px 12px' }}>
                <input type="checkbox" checked={config.knowledgeIds.includes(snippet.id)} onChange={() => toggleKnowledge(snippet.id)} />
                <span><strong>{snippet.icon} {snippet.title}:</strong> <span className="hint-text">{snippet.text}</span></span>
              </label>
            ))}
          </div>
        </div>

        <div className="field mt-12">
          <label className="label">📐 Reply contract</label>
          <div className="guard-spec">{MERIDIAN.replyContract}</div>
        </div>

        <div className="row mt-12">
          <span className="label">🧠 Judge model</span>
          <select className="llm-select" value={judgeModel.provider} onChange={(e) => {
            const provider = llmConfig.providers.find((p) => p.id === e.target.value);
            setJudgeModel({ provider: e.target.value, model: provider?.defaultModel || '' });
          }}>
            <option value="__same__">same as generator (top bar)</option>
            {llmConfig.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {judgeModel.provider !== '__same__' && (
            <select className="llm-select" value={judgeModel.model} onChange={(e) => setJudgeModel({ ...judgeModel, model: e.target.value })}>
              {(llmConfig.providers.find((p) => p.id === judgeModel.provider)?.models || []).map((m) => (
                <option key={m.id} value={m.id}>{m.label || m.id}</option>
              ))}
            </select>
          )}
          <span className="hint-text">the generator follows the top-bar selector — match model to task</span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">⚡</span>Action catalog &amp; blast-radius tiers</div>
        <p className="hint-text mt-8">Change an action&apos;s tier to see how the human gate reacts. Restricted actions are blocked outright.</p>
        <div className="table-wrap mt-12">
          <table className="compare-table">
            <thead><tr><th>Action</th><th>Command</th><th>Tier</th><th>Rationale</th></tr></thead>
            <tbody>
              {ACTION_CATALOG.map((action) => {
                const tier = config.tierOverrides[action.id] || action.tier;
                return (
                  <tr key={action.id}>
                    <td><span className="badge badge-provider">{action.icon} {action.name}</span></td>
                    <td className="font-mono mono-sm" style={{ color: 'var(--text-muted)' }}>{action.command}</td>
                    <td>
                      <select className="llm-select" value={tier} onChange={(e) => setTierOverride(action.id, e.target.value)}>
                        {TIERS.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
                      </select>
                    </td>
                    <td className="text-muted">{action.rationale}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">🛡️</span>Guardrails for this scenario</div>
        <div className="mt-12"><ValidatorConfig guard={config.guard} onChange={(g) => setConfig((prev) => ({ ...prev, guard: g }))} compact /></div>
        <div className="row mt-12">
          <span className="label">🔁 Repair retries</span>
          {[0, 1, 2].map((n) => (
            <button key={n} className={`chip ${config.guard.retries === n ? 'chip-active' : ''}`} onClick={() => setConfig((prev) => ({ ...prev, guard: { ...prev.guard, retries: n } }))}>{n}</button>
          ))}
        </div>
      </div>

      <button className="btn btn-primary btn-block" onClick={onGoSimulate}>▶ Go to the Simulator</button>
    </div>
  );
};

// ── Simulate ─────────────────────────────────────────────────────────────

const ConvoBubble = ({ message }) => {
  if (message.action) {
    const action = message.action;
    return (
      <div className="convo-bubble">
        <div className="convo-who">⚡ {action.name} · {action.tier} tier · {action.tierPolicy}</div>
        <div className="hitl-command mt-8">{action.command}</div>
        <div className="hint-text mt-8">{message.awaiting ? '⏸ Waiting for human approval…' : action.preview}</div>
      </div>
    );
  }
  return (
    <div className="convo-bubble">
      <div className="convo-who">{message.icon} · {message.who}{message.provider ? ` · ${message.provider}/${message.model}` : ''}{message.latencyMs ? ` · ${message.latencyMs}ms` : ''}</div>
      {message.text && <div className="convo-body"><OutputBody text={message.text} /></div>}
      {message.verdict && <div className="row mt-8"><span className="badge badge-muted">verdict: {message.verdict}</span></div>}
    </div>
  );
};

const SimulateTab = ({ llmConfig, config, judgeModel }) => {
  const [input, setInput] = useState(SIM_PRESETS[0].text);
  const [preset, setPreset] = useState(SIM_PRESETS[0]);
  const sim = useSimRun();

  const running = sim.status === 'running' || sim.status === 'paused';
  const awaiting = sim.status === 'awaiting_hitl';

  const knowledge = useMemo(
    () => KNOWLEDGE_SNIPPETS.filter((k) => config.knowledgeIds.includes(k.id)).map((k) => k.text).join('\n'),
    [config.knowledgeIds]
  );

  const start = () => {
    sim.start({
      input,
      preset: preset ? { simulates: preset.simulates } : null,
      guard: config.guard,
      scenario: {
        knowledge,
        systemPrompt: config.systemPrompt,
        replyContract: MERIDIAN.replyContract,
        tierOverrides: config.tierOverrides,
        enableActions: true
      },
      mode: llmConfig.mode,
      llm: llmConfig.llm,
      judgeLlm: judgeModel.provider === '__same__' ? null : judgeModel
    });
  };

  return (
    <div className="stack">
      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">👤</span>Customer message</div>
        <div className="chips mt-12 mb-8">
          {SIM_PRESETS.map((p) => (
            <button
              key={p.id}
              className={`chip ${preset?.id === p.id ? 'chip-active' : ''}`}
              onClick={() => { setPreset(p); setInput(p.text); }}
              title={p.text}
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
        <textarea className="textarea" rows={3} value={input} onChange={(e) => { setInput(e.target.value); setPreset(null); }} />

        <div className="row mt-12">
          <button className="btn btn-primary" disabled={running || awaiting} onClick={start}>
            {running ? '⏳ Running…' : '▶ Run'}
          </button>
          {sim.status === 'paused' && <button className="btn btn-pass" onClick={sim.resume}>▶ Resume</button>}
          {sim.status === 'running' && <button className="btn btn-amber" onClick={sim.pause}>⏸ Pause</button>}
          {sim.status === 'paused' && <button className="btn btn-cyan" onClick={sim.step}>⏭ Step</button>}
          <button className="btn btn-ghost" disabled={sim.status === 'idle'} onClick={sim.reset}>↺ Reset</button>
          <span className="hint-text">status: {sim.status}{llmConfig.mode === 'live' ? ` · 🌐 ${llmConfig.provider}/${llmConfig.effectiveModel}` : ' · 🧪 mock'}</span>
        </div>
      </div>

      {awaiting && sim.hitlRequest && (
        <HitlPanel action={sim.hitlRequest} onAnswer={sim.answerHitl} />
      )}

      {sim.verdict && (
        <VerdictBanner
          verdict={sim.verdict}
          reason={sim.reason}
          badges={[
            { label: `${sim.metrics.checksRun} checks`, cls: 'badge-muted' },
            { label: `${sim.metrics.checksFailed} failed`, cls: sim.metrics.checksFailed ? 'badge-danger' : 'badge-pass' },
            { label: `actions: ${sim.auditLog.length}`, cls: 'badge-amber' }
          ]}
        />
      )}

      {sim.status !== 'idle' && (
        <MetricsBar metrics={sim.metrics} mode={llmConfig.mode} model={`${llmConfig.provider}/${llmConfig.effectiveModel}`} />
      )}

      {sim.convo.length > 0 && (
        <div className="panel">
          <div className="panel-title"><span className="panel-title-icon">💬</span>Conversation run — {formatClock(new Date())}</div>
          <div className="convo mt-12">
            {sim.convo.map((message, i) => (
              <div className={`convo-msg ${message.kind}`} key={i}>
                <div className="convo-avatar">{message.icon}</div>
                <ConvoBubble message={message} />
              </div>
            ))}
            {sim.status === 'running' && (
              <div className="convo-msg msg-guard">
                <div className="convo-avatar">⏳</div>
                <div className="convo-bubble"><div className="convo-who">pipeline</div><div className="convo-body hint-text">guardrails working…</div></div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="split-grid">
        <div className="panel">
          <div className="panel-title"><span className="panel-title-icon">📈</span>Production signals</div>
          <div className="mt-12"><SignalPanel validatorCounts={sim.validatorCounts} runsHistory={sim.runsHistory} /></div>
        </div>

        <div className="panel">
          <div className="panel-title"><span className="panel-title-icon">🧾</span>Audit log</div>
          <div className="mt-12"><AuditLogTable entries={sim.auditLog} /></div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">📜</span>Execution trace</div>
        <div className="mt-12"><ExecutionTrace entries={sim.entries} running={sim.status === 'running'} /></div>
      </div>
    </div>
  );
};

// ── Section shell (config lifted so Configure → Simulate share it) ───────

const SimulatorSection = ({ llmConfig }) => {
  const [subTab, setSubTab] = useState('concepts');
  const [judgeModel, setJudgeModel] = useState({ provider: '__same__', model: '' });
  const [config, setConfig] = useState(() => ({
    systemPrompt: MERIDIAN.systemPrompt,
    knowledgeIds: KNOWLEDGE_SNIPPETS.map((k) => k.id),
    tierOverrides: {},
    guard: JSON.parse(JSON.stringify(SIM_GUARD_DEFAULTS))
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader icon={SIM_HEADER.icon} title={SIM_HEADER.title} subtitle={SIM_HEADER.subtitle} variant="teal" />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'concepts' && <ConceptsTab />}
          {subTab === 'configure' && (
            <ConfigureTab config={config} setConfig={setConfig} llmConfig={llmConfig} judgeModel={judgeModel} setJudgeModel={setJudgeModel} onGoSimulate={() => setSubTab('simulate')} />
          )}
          {subTab === 'simulate' && <SimulateTab llmConfig={llmConfig} config={config} judgeModel={judgeModel} />}
        </div>
      </div>
    </div>
  );
};

export default SimulatorSection;

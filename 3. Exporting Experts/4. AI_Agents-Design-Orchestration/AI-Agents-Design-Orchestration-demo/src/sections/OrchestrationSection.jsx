/**
 * OrchestrationSection Component
 * Tab 3: orchestration concepts, run configuration (scenario, topology,
 * control structure, guardrails, agent roster with per-agent LLMs) and the
 * interactive simulator with playback controls and a HITL approval gate.
 */

import { useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import LifecycleStepper from '../components/LifecycleStepper.jsx';
import OrchestrationCanvas from '../components/OrchestrationCanvas.jsx';
import ExecutionTrace from '../components/ExecutionTrace.jsx';
import MetricsBar from '../components/MetricsBar.jsx';
import {
  ORCHESTRATION_HEADER,
  ORCHESTRATION_STEPS,
  TOPOLOGIES,
  CONTROL_STRUCTURES,
  FAILURE_MODES,
  AGENT_ROSTER,
  SCENARIOS,
  GUARDRAIL_DEFAULTS,
  getAgent,
  getScenario
} from '../constants/orchestrationConstants.js';
import { useOrchestrationSim } from '../hooks/useOrchestrationSim.js';
import { formatMessage } from '../utils/formatters.js';

const SUBTABS = [
  { id: 'concepts', icon: '📚', label: 'Concepts' },
  { id: 'configure', icon: '⚙️', label: 'Configure' },
  { id: 'simulate', icon: '▶️', label: 'Simulator' }
];

const STATUS_META = {
  idle: { label: 'Idle', class: 'badge-muted' },
  running: { label: 'Running', class: 'badge-provider' },
  paused: { label: 'Paused', class: 'badge-amber' },
  awaiting_hitl: { label: 'Awaiting human approval', class: 'badge-amber' },
  done: { label: 'Done', class: 'badge-provider' },
  stopped: { label: 'Stopped', class: 'badge-danger' },
  error: { label: 'Error', class: 'badge-danger' }
};

/* ============ Concepts tab ============ */

const ConceptsTab = () => (
  <div className="stack">
    <h3 className="subheading">🔁 The 7-step orchestration process</h3>
    <div className="card-grid">
      {ORCHESTRATION_STEPS.map((step, idx) => (
        <div key={step.id} className="panel accent-left">
          <div className="row mb-8">
            <span style={{ fontSize: 22 }}>{step.icon}</span>
            <strong>{idx + 1}. {step.label}</strong>
          </div>
          <p>{step.text}</p>
        </div>
      ))}
    </div>

    <h3 className="subheading">🕸️ Core orchestration topologies</h3>
    <div className="card-grid">
      {TOPOLOGIES.map((topology) => (
        <div key={topology.id} className="panel">
          <div className="row-between mb-8">
            <div className="row">
              <span style={{ fontSize: 22 }}>{topology.icon}</span>
              <strong>{topology.name}</strong>
            </div>
            <div className="row">
              <span className="badge badge-cyan">latency: {topology.latency}</span>
              <span className="badge badge-amber">safety: {topology.safety}</span>
            </div>
          </div>
          <p>{topology.text}</p>
        </div>
      ))}
    </div>

    <h3 className="subheading">👑 Control structures — who is the boss?</h3>
    <div className="card-grid">
      {CONTROL_STRUCTURES.map((structure) => (
        <div key={structure.id} className="panel">
          <div className="row-between mb-8">
            <div className="row">
              <span style={{ fontSize: 22 }}>{structure.icon}</span>
              <strong>{structure.name}</strong>
            </div>
            <span className={`badge ${structure.id === 'decentralized' ? 'badge-danger' : 'badge-provider'}`}>
              {structure.production}
            </span>
          </div>
          <p>{structure.text}</p>
        </div>
      ))}
    </div>

    <h3 className="subheading">🛟 Failure modes &amp; their guards</h3>
    <div className="table-wrap">
      <table className="compare-table">
        <thead>
          <tr><th>Failure mode</th><th>Guardrail</th></tr>
        </thead>
        <tbody>
          {FAILURE_MODES.map((mode) => (
            <tr key={mode.failure}>
              <td>{mode.icon} {mode.failure}</td>
              <td>{mode.guard}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

/* ============ Configure tab ============ */

const RosterEntry = ({ entry, providers, onChange }) => {
  const [expanded, setExpanded] = useState(false);
  const agent = getAgent(entry.id);

  const selectedProvider = entry.provider || '__global__';
  const providerInfo = providers.find((p) => p.id === entry.provider);
  const models = providerInfo?.models || [];

  return (
    <div className="panel" style={{ opacity: entry.enabled ? 1 : 0.55 }}>
      <div className="row-between">
        <label className="row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={entry.enabled}
            onChange={(e) => onChange({ ...entry, enabled: e.target.checked })}
            style={{ accentColor: 'var(--accent-bright)', width: 16, height: 16 }}
          />
          <span style={{ fontSize: 18 }}>{agent.icon}</span>
          <div>
            <strong>{agent.name}</strong>
            <div className="hint-text">{agent.role}</div>
          </div>
        </label>

        <div className="row">
          <select
            className="llm-select"
            value={selectedProvider}
            onChange={(e) => {
              const provider = e.target.value === '__global__' ? '' : e.target.value;
              const info = providers.find((p) => p.id === provider);
              onChange({ ...entry, provider, model: info?.defaultModel || '' });
            }}
            aria-label={`LLM for ${agent.name}`}
          >
            <option value="__global__">🌍 Global LLM</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.keyConfigured ? '' : ' (no key)'}</option>
            ))}
          </select>
          {entry.provider && (
            <select
              className="llm-select"
              value={entry.model || providerInfo?.defaultModel || ''}
              onChange={(e) => onChange({ ...entry, model: e.target.value })}
              aria-label={`Model for ${agent.name}`}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => setExpanded(!expanded)}>
            {expanded ? '▲ instructions' : '▼ instructions'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-12">
          <span className="label">Agent instructions</span>
          <textarea
            className="textarea textarea-mono mt-8"
            value={entry.instructions}
            onChange={(e) => onChange({ ...entry, instructions: e.target.value })}
          />
        </div>
      )}
    </div>
  );
};

const ConfigureTab = ({ config, setConfig, onGoSimulate, llmConfig }) => {
  const { scenarioId, task, topology, control, guardrails, roster } = config;

  const onScenarioChange = (id) => {
    const scenario = getScenario(id);
    setConfig({
      ...config,
      scenarioId: id,
      task: scenario.task,
      roster: scenario.agents.map((agentId) => ({
        id: agentId,
        enabled: true,
        provider: '',
        model: '',
        instructions: getAgent(agentId).instructions
      }))
    });
  };

  const updateRosterEntry = (entry) => {
    setConfig({ ...config, roster: roster.map((r) => (r.id === entry.id ? entry : r)) });
  };

  const scenario = getScenario(scenarioId);

  return (
    <div className="stack">
      <h3 className="subheading">🎯 Scenario</h3>
      <div className="chips">
        {SCENARIOS.map((s) => (
          <button key={s.id} className={`chip ${scenarioId === s.id ? 'chip-active' : ''}`} onClick={() => onScenarioChange(s.id)}>
            <span>{s.icon}</span> {s.name}
          </button>
        ))}
      </div>
      <div className="panel">
        <div className="field">
          <label className="label">Task / goal {scenario.id === 'custom' && '(write your own)'}</label>
          <textarea
            className="textarea"
            value={task}
            onChange={(e) => setConfig({ ...config, task: e.target.value })}
            placeholder="Describe the goal the agent team should accomplish…"
          />
        </div>
      </div>

      <h3 className="subheading">🕸️ Topology &amp; control structure</h3>
      <div className="split-grid">
        <div className="panel">
          <span className="label">Topology — how agents run</span>
          <div className="stack-sm mt-8">
            {TOPOLOGIES.map((t) => (
              <button
                key={t.id}
                className={`chip ${topology === t.id ? 'chip-active' : ''}`}
                onClick={() => setConfig({ ...config, topology: t.id })}
                style={{ width: '100%', justifyContent: 'flex-start' }}
              >
                <span>{t.icon}</span> {t.name} — <span className="hint-text">{t.latency} latency, {t.safety.toLowerCase()} safety</span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <span className="label">Control structure — who decides</span>
          <div className="stack-sm mt-8">
            {CONTROL_STRUCTURES.map((c) => (
              <button
                key={c.id}
                className={`chip ${control === c.id ? 'chip-active' : ''}`}
                onClick={() => setConfig({ ...config, control: c.id })}
                style={{ width: '100%', justifyContent: 'flex-start' }}
              >
                <span>{c.icon}</span> {c.name}
              </button>
            ))}
          </div>
          <p className="hint-text mt-8">
            Centralized routes everything through the orchestrator; decentralized lets peers talk directly (consensus, no synthesis boss); federated adds policy-engine checks between steps.
          </p>
        </div>
      </div>

      <h3 className="subheading">🛟 Guardrails</h3>
      <div className="panel stack-sm">
        <div className="row">
          <div className="field" style={{ flex: 1, minWidth: 140 }}>
            <label className="label">Max steps</label>
            <input
              className="input"
              type="number"
              min="4"
              max="60"
              value={guardrails.maxSteps}
              onChange={(e) => setConfig({ ...config, guardrails: { ...guardrails, maxSteps: Number(e.target.value) || 24 } })}
            />
          </div>
          <div className="field" style={{ flex: 1, minWidth: 140 }}>
            <label className="label">Token budget</label>
            <input
              className="input"
              type="number"
              min="5000"
              step="5000"
              value={guardrails.tokenBudget}
              onChange={(e) => setConfig({ ...config, guardrails: { ...guardrails, tokenBudget: Number(e.target.value) || 60000 } })}
            />
          </div>
        </div>
        <label className="row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={guardrails.policyCheck}
            onChange={(e) => setConfig({ ...config, guardrails: { ...guardrails, policyCheck: e.target.checked } })}
            style={{ accentColor: 'var(--accent-bright)' }}
          />
          <span>🛡️ Federated policy checks between steps</span>
        </label>
        <label className="row" style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={guardrails.hitl}
            onChange={(e) => setConfig({ ...config, guardrails: { ...guardrails, hitl: e.target.checked } })}
            style={{ accentColor: 'var(--accent-bright)' }}
          />
          <span>👤 Human-in-the-loop approval gate</span>
        </label>
      </div>

      <h3 className="subheading">👥 Agent roster <span className="hint-text">(pick a specialized LLM per agent — match model to task)</span></h3>
      <div className="stack">
        {roster.map((entry) => (
          <RosterEntry
            key={entry.id}
            entry={entry}
            providers={llmConfig.providers}
            onChange={updateRosterEntry}
          />
        ))}
      </div>

      <div className="row">
        <button className="btn btn-primary" onClick={onGoSimulate}>
          ▶ Go to the Simulator
        </button>
        <span className="hint-text">
          Mode: {llmConfig.mode === 'live' ? `🌐 Live (${llmConfig.llm.provider}/${formatConfiguredModel(llmConfig)})` : '🧪 Mock (offline simulation)'}
        </span>
      </div>
    </div>
  );
};

const formatConfiguredModel = (llmConfig) => llmConfig.llm.model || llmConfig.providerInfo?.defaultModel || '';

const previewAgents = (config, llmConfig) =>
  config.roster
    .filter((entry) => entry.enabled)
    .map((entry) => {
      const agent = getAgent(entry.id);
      const provider = entry.provider || llmConfig.llm.provider;
      const model = entry.provider
        ? (entry.model || llmConfig.providers.find((p) => p.id === entry.provider)?.defaultModel || '')
        : (llmConfig.llm.model || '');
      return { ...agent, id: entry.id, provider, model };
    });

/* ============ Simulator tab ============ */

const HitlPanel = ({ gate, onAnswer }) => {
  const [feedback, setFeedback] = useState('');

  return (
    <div className="hitl-panel">
      <div className="hitl-title">👤 {gate.title}</div>
      <p className="mb-12">{gate.reason}</p>
      {gate.draft && (
        <div className="mb-12">
          <span className="label">Output awaiting review</span>
          <pre className="mono mono-sm mt-8" style={{ maxHeight: 180, overflowY: 'auto' }}>{gate.draft}</pre>
        </div>
      )}
      <div className="field mb-12">
        <label className="label">Revision feedback (optional)</label>
        <input
          className="input"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="e.g. Tighten the rollback section and add an owner per step."
        />
      </div>
      <div className="row">
        <button className="btn btn-primary" onClick={() => onAnswer(true, feedback)}>✅ Approve &amp; continue</button>
        <button className="btn btn-amber" onClick={() => onAnswer(false, feedback)}>🔄 Request revision</button>
      </div>
    </div>
  );
};

const SimulatorTab = ({ config, llmConfig, sim }) => {
  const [inspectorTab, setInspectorTab] = useState('trace');
  const { mode, llm, keyConfigured, providerInfo } = llmConfig;
  const statusMeta = STATUS_META[sim.status] || STATUS_META.idle;

  const canRun = config.task.trim().length > 0 && !['running', 'awaiting_hitl'].includes(sim.status);

  const run = () => sim.start(config, mode, llm);

  return (
    <div className="stack">
      <div className="panel">
        <div className="row-between mb-12">
          <div className="row">
            <span className={`badge ${statusMeta.class}`}>{statusMeta.label}</span>
            {sim.runInfo && (
              <>
                <span className="badge badge-cyan">{sim.runInfo.topology}</span>
                <span className="badge badge-violet">{sim.runInfo.control}</span>
                <span className="badge badge-muted">{sim.runInfo.workers} workers · {sim.runInfo.mode === 'live' ? 'live' : 'mock'}</span>
              </>
            )}
          </div>
          <div className="row">
            {sim.status !== 'running' && sim.status !== 'awaiting_hitl' && (
              <button className="btn btn-primary" onClick={run} disabled={!canRun}>▶ Run</button>
            )}
            {sim.status === 'running' && <button className="btn btn-amber" onClick={sim.pause}>⏸ Pause</button>}
            {sim.status === 'paused' && <button className="btn btn-primary" onClick={sim.resume}>▶ Resume</button>}
            <button className="btn btn-ghost" onClick={sim.stepOnce} disabled={['running', 'awaiting_hitl', 'idle'].includes(sim.status)}>⏭ Step</button>
            <button className="btn btn-danger" onClick={sim.reset} disabled={sim.status === 'idle'}>↺ Reset</button>
          </div>
        </div>

        <p className="hint-text">
          🧭 Goal: {config.task ? config.task.slice(0, 140) : '—'}
          {mode === 'live'
            ? ` · 🌐 Live LLM: global ${providerInfo?.name}/${llm.model}, per-agent overrides apply.`
            : ' · 🧪 Mock: deterministic simulation - perfect for rehearsal.'}
          {mode === 'live' && !keyConfigured && ' ⚠️ Provider key missing on the server.'}
        </p>
      </div>

      <LifecycleStepper phaseIdx={sim.phaseIdx} />

      <OrchestrationCanvas
        agents={sim.agents.length > 0 ? sim.agents : previewAgents(config, llmConfig)}
        agentStates={sim.agentStates}
        messages={sim.messages}
        topology={config.topology}
        control={config.control}
      />

      {sim.pendingHitl && (
        <HitlPanel gate={sim.pendingHitl} onAnswer={sim.answerHitl} />
      )}

      <div className="panel">
        <div className="subtabs" style={{ padding: 0, borderBottom: 'none', marginBottom: 12 }}>
          {[
            { id: 'trace', icon: '🗒️', label: 'Execution trace' },
            { id: 'blackboard', icon: '🔄', label: 'Shared blackboard' },
            { id: 'metrics', icon: '📊', label: 'Metrics & guardrails' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`subtab-btn ${inspectorTab === tab.id ? 'subtab-active' : ''}`}
              onClick={() => setInspectorTab(tab.id)}
            >
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        {inspectorTab === 'trace' && (
          <div className="stack">
            {sim.finalOutput && (
              <div className="panel" style={{ borderLeft: '3px solid var(--accent-bright)' }}>
                <h3 className="mb-8">🏁 Final output</h3>
                <div className="md-body" dangerouslySetInnerHTML={{ __html: formatMessage(sim.finalOutput) }} />
              </div>
            )}
            <ExecutionTrace
              entries={sim.entries}
              status={sim.status}
              emptyHint="Press Run to orchestrate the agent team - every step, message and gate lands here."
            />
          </div>
        )}

        {inspectorTab === 'blackboard' && (
          sim.blackboard ? (
            <pre className="mono" style={{ maxHeight: 420, overflowY: 'auto' }}>{JSON.stringify(sim.blackboard, null, 2)}</pre>
          ) : (
            <div className="empty-state"><div className="empty-icon">🔄</div>The shared blackboard fills up as agents post results during the run.</div>
          )
        )}

        {inspectorTab === 'metrics' && (
          <div className="stack">
            <MetricsBar metrics={sim.metrics} mode={mode} provider={llm.provider} model={llm.model} />
            {sim.policyEvents.length > 0 && (
              <div className="panel">
                <h3 className="mb-12">🛡️ Policy engine checks</h3>
                <div className="stack-sm">
                  {sim.policyEvents.map((check, idx) => (
                    <div key={idx} className={`trace-gate ${check.passed ? '' : 'gate-failed'}`}>
                      <span>{check.passed ? '✅' : '🚫'}</span>
                      <div>
                        <strong>{check.name}</strong> {check.label ? <span className="badge badge-muted">{check.label}</span> : null}
                        <div className="hint-text mt-8">{check.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {sim.guardrailEvents.length > 0 && (
              <div className="panel">
                <h3 className="mb-12" style={{ color: 'var(--danger-text)' }}>🛑 Guardrail events</h3>
                <div className="stack-sm">
                  {sim.guardrailEvents.map((event, idx) => (
                    <div key={idx} className="trace-gate gate-failed">🛑 <div><strong>{event.name}</strong> — {event.detail}</div></div>
                  ))}
                </div>
              </div>
            )}
            {sim.policyEvents.length === 0 && sim.guardrailEvents.length === 0 && (
              <div className="empty-state"><div className="empty-icon">📊</div>Metrics, policy checks and guardrail events appear here during the run.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============ Section shell ============ */

const initialRoster = (scenarioId) => {
  const scenario = getScenario(scenarioId);
  return scenario.agents.map((agentId) => ({
    id: agentId,
    enabled: true,
    provider: '',
    model: '',
    instructions: getAgent(agentId).instructions
  }));
};

const OrchestrationSection = ({ llmConfig }) => {
  const [subTab, setSubTab] = useState('concepts');
  const [config, setConfig] = useState({
    scenarioId: SCENARIOS[0].id,
    task: SCENARIOS[0].task,
    topology: 'sequential',
    control: 'centralized',
    guardrails: { ...GUARDRAIL_DEFAULTS },
    roster: initialRoster(SCENARIOS[0].id)
  });
  const sim = useOrchestrationSim();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader title={ORCHESTRATION_HEADER.title} subtitle={ORCHESTRATION_HEADER.subtitle} />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'concepts' && <ConceptsTab />}
          {subTab === 'configure' && (
            <ConfigureTab config={config} setConfig={setConfig} onGoSimulate={() => setSubTab('simulate')} llmConfig={llmConfig} />
          )}
          {subTab === 'simulate' && (
            <SimulatorTab config={config} llmConfig={llmConfig} sim={sim} />
          )}
        </div>
      </div>
    </div>
  );
};

export default OrchestrationSection;

import { useMemo, useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import ExecutionTrace from '../components/ExecutionTrace.jsx';
import MetricsBar from '../components/MetricsBar.jsx';
import VerdictBanner from '../components/VerdictBanner.jsx';
import RedactionDiff from '../components/RedactionDiff.jsx';
import PipelineDiagram from '../components/PipelineDiagram.jsx';
import ValidatorConfig from '../components/ValidatorConfig.jsx';
import OutputBody from '../components/OutputBody.jsx';
import { useGuardRun, runPipelineSilent } from '../hooks/useGuardRun.js';
import {
  LAB_HEADER,
  VALIDATORS,
  PRESET_INPUTS,
  GUARD_DEFAULTS,
  REPLY_SCHEMA
} from '../constants/labConstants.js';
import { WORKBENCH_PIPELINE, CHECK_ACTION_MODEL } from '../constants/foundationsConstants.js';
import { KNOWLEDGE_SNIPPETS, MERIDIAN } from '../constants/simulatorConstants.js';
import { formatMs, formatTokens } from '../utils/metrics.js';

const SUBTABS = [
  { id: 'explore', icon: '📚', label: 'Explore' },
  { id: 'workbench', icon: '🧪', label: 'Workbench' },
  { id: 'compare', icon: '⚖️', label: 'Compare' }
];

const DEFAULT_SOURCES = KNOWLEDGE_SNIPPETS.map((k) => k.text).join('\n');

// ── Explore ──────────────────────────────────────────────────────────────

const ExploreTab = () => (
  <div className="stack">
    <div className="panel accent-left">
      <div className="panel-title"><span className="panel-title-icon">⚖️</span>{CHECK_ACTION_MODEL.title}</div>
      <p className="hint-text mt-8">{CHECK_ACTION_MODEL.text}</p>
      <div className="card-grid mt-12">
        {CHECK_ACTION_MODEL.actions.map((action) => (
          <div className="icon-card" key={action.id} style={{ padding: 10 }}>
            <div className="icon-card-title"><span>{action.icon}</span><span className={`badge ${action.cls}`}>{action.label}</span></div>
            <div className="icon-card-text" style={{ fontSize: 11.5 }}>{action.text}</div>
          </div>
        ))}
      </div>
    </div>

    <div className="subheading">The 6 guardrails every LLM system needs</div>
    <div className="card-grid">
      {VALIDATORS.filter((v) => v.core).map((validator) => (
        <div className="icon-card" key={validator.id}>
          <div className="icon-card-title">
            <span className="icon-card-icon">{validator.icon}</span>
            <span className="flex-1">{validator.name}</span>
            <span className={`badge ${validator.kind === 'hybrid' ? 'badge-violet' : 'badge-amber'}`}>{validator.kind === 'hybrid' ? 'det + judge' : 'deterministic'}</span>
          </div>
          <div className="row mb-8">
            {validator.stages.map((stage) => <span className="badge badge-muted" key={stage}>{stage} guard</span>)}
            <span className={`badge ${validator.color === 'danger' ? 'badge-danger' : validator.color === 'violet' ? 'badge-violet' : 'badge-amber'}`}>{validator.category}</span>
          </div>
          <div className="icon-card-text">{validator.what}</div>
          <div className="stack-sm mt-8">
            {validator.checks.map((check, i) => (
              <div className="hint-text" key={i}>▸ {check}</div>
            ))}
          </div>
          <div className="hint-text mt-8 mono-sm" style={{ color: 'var(--text-muted)' }}>e.g. {validator.example}</div>
          <div className="row mt-8"><span className="badge badge-cyan">default action: {validator.defaultAction}</span></div>
        </div>
      ))}
    </div>

    <div className="subheading">Two utilities worth knowing</div>
    <div className="card-grid">
      {VALIDATORS.filter((v) => !v.core).map((validator) => (
        <div className="icon-card panel-deep" key={validator.id}>
          <div className="icon-card-title">
            <span className="icon-card-icon">{validator.icon}</span>
            <span className="flex-1">{validator.name}</span>
          </div>
          <div className="icon-card-text">{validator.what}</div>
        </div>
      ))}
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">📐</span>The reply contract</div>
      <p className="hint-text mt-8">The workbench enforces this structured output — valid JSON, required keys, typed fields — before any downstream service sees the reply:</p>
      <div className="md-code-block mt-8">
        <div className="md-code-lang">json</div>
        <pre>{REPLY_SCHEMA.display}</pre>
      </div>
    </div>
  </div>
);

// ── Workbench ────────────────────────────────────────────────────────────

const JudgeModelSelect = ({ providers, judgeModel, onChange }) => (
  <div className="row">
    <span className="label">🧠 Judge model</span>
    <select className="llm-select" value={judgeModel.provider} onChange={(e) => {
      const provider = providers.find((p) => p.id === e.target.value);
      onChange({ provider: e.target.value, model: provider?.defaultModel || '' });
    }}>
      <option value="__same__">same as generator (top bar)</option>
      {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
    {judgeModel.provider !== '__same__' && (
      <select className="llm-select" value={judgeModel.model} onChange={(e) => onChange({ ...judgeModel, model: e.target.value })}>
        {(providers.find((p) => p.id === judgeModel.provider)?.models || []).map((m) => (
          <option key={m.id} value={m.id}>{m.label || m.id}</option>
        ))}
      </select>
    )}
  </div>
);

const WorkbenchTab = ({ llmConfig, input, setInput, preset, setPreset, sources, setSources, guard, setGuard, judgeModel, setJudgeModel, runState, run, abort, reset }) => {
  const running = runState.status === 'running';
  const redactionIn = runState.redactions.input;
  const redactionOut = runState.redactions.output;

  return (
    <div className="stack">
      <div className="split-grid">
        <div className="panel">
          <div className="panel-title"><span className="panel-title-icon">👤</span>Customer message</div>
          <div className="chips mt-12 mb-8">
            {PRESET_INPUTS.map((p) => (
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
          <textarea className="textarea" rows={4} value={input} onChange={(e) => { setInput(e.target.value); setPreset(null); }} placeholder="Type a customer message, or pick a preset above…" />

          <div className="field mt-12">
            <label className="label">📚 Retrieved sources (grounding context)</label>
            <textarea className="textarea textarea-mono" rows={6} value={sources} onChange={(e) => setSources(e.target.value)} />
          </div>

          <div className="row mt-12">
            <button className="btn btn-primary" disabled={running} onClick={() => run({
              input, preset, guard,
              scenario: { knowledge: sources, systemPrompt: MERIDIAN.systemPrompt, replyContract: MERIDIAN.replyContract, enableActions: false },
              mode: llmConfig.mode,
              llm: llmConfig.llm,
              judgeLlm: judgeModel.provider === '__same__' ? null : judgeModel
            })}>
              {running ? '⏳ Running…' : '▶ Run through the Guard'}
            </button>
            {running && <button className="btn btn-danger" onClick={abort}>■ Stop</button>}
            {runState.status !== 'idle' && !running && <button className="btn btn-ghost" onClick={reset}>Reset</button>}
          </div>
          <div className="hint-text mt-8">
            Mode: {llmConfig.mode === 'live' ? `🌐 live — ${llmConfig.provider}/${llmConfig.effectiveModel}` : '🧪 mock — deterministic, offline'}
          </div>
        </div>

        <div className="panel">
          <div className="row-between">
            <div className="panel-title"><span className="panel-title-icon">🛡️</span>Guard configuration</div>
            <span className="badge badge-amber">Guard object</span>
          </div>
          <div className="mt-12"><ValidatorConfig guard={guard} onChange={setGuard} /></div>

          <div className="panel-deep panel mt-12">
            <div className="stack-sm">
              <JudgeModelSelect providers={llmConfig.providers} judgeModel={judgeModel} onChange={setJudgeModel} />
              <div className="row">
                <span className="label">🔁 Repair retries</span>
                {[0, 1, 2].map((n) => (
                  <button key={n} className={`chip ${guard.retries === n ? 'chip-active' : ''}`} onClick={() => setGuard({ ...guard, retries: n })}>{n}</button>
                ))}
              </div>
            </div>
          </div>

          <details className="mt-12">
            <summary className="hint-text" style={{ cursor: 'pointer' }}>Guard spec (JSON) — what a Guard object looks like in code</summary>
            <div className="guard-spec mt-8">{JSON.stringify({ ...guard, sources: sources.slice(0, 80) + '…' }, null, 2)}</div>
          </details>
        </div>
      </div>

      <PipelineDiagram spec={WORKBENCH_PIPELINE} activeNodeIds={runState.activeNodes} completedNodeIds={runState.completedNodes} />

      {runState.verdict && (
        <VerdictBanner
          verdict={runState.verdict}
          reason={runState.reason}
          badges={[
            { label: runState.metrics.checksRun + ' checks', cls: 'badge-muted' },
            { label: runState.metrics.checksFailed + ' failed', cls: runState.metrics.checksFailed ? 'badge-danger' : 'badge-pass' },
            ...(runState.attempts > 1 ? [{ label: `attempt ${runState.attempts}`, cls: 'badge-amber' }] : [])
          ]}
        />
      )}

      {runState.status !== 'idle' && (
        <MetricsBar metrics={runState.metrics} mode={llmConfig.mode} model={`${runState.metrics.llmCalls ? '' : ''}${llmConfig.provider}/${llmConfig.effectiveModel}`} />
      )}

      {(redactionIn || redactionOut) && (
        <div className="panel">
          <div className="panel-title"><span className="panel-title-icon">🖍️</span>Redaction diff</div>
          <div className="stack mt-12">
            {redactionIn && (
              <div className="stack-sm">
                <div className="subheading">Input — what reached the model</div>
                <RedactionDiff before={redactionIn.before} after={redactionIn.after} findings={redactionIn.findings} note={redactionIn.note} />
              </div>
            )}
            {redactionOut && (
              <div className="stack-sm">
                <div className="subheading">Output — what leaves the system</div>
                <RedactionDiff before={redactionOut.before} after={redactionOut.after} findings={redactionOut.findings} note={redactionOut.note} />
              </div>
            )}
          </div>
        </div>
      )}

      {runState.finalOutput && (
        <div className="panel pass-left">
          <div className="panel-title"><span className="panel-title-icon">💬</span>Final output (post-guardrails)</div>
          <div className="mt-8"><OutputBody text={runState.finalOutput} /></div>
        </div>
      )}

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">📜</span>Execution trace</div>
        <div className="mt-12">
          <ExecutionTrace entries={runState.entries} running={running} />
        </div>
      </div>
    </div>
  );
};

// ── Compare ──────────────────────────────────────────────────────────────

const MODEL_PRESETS = ['anthropic/claude-sonnet-5-5', 'openai/gpt-4o', 'glm/glm-5.4', 'deepseek/deepseek-chat', 'ollama/qwen2.5:1.5b'];

const CompareTab = ({ llmConfig, input, preset, sources, guard }) => {
  const [selectedModels, setSelectedModels] = useState(['anthropic/claude-sonnet-5-5', 'glm/glm-5.4', 'ollama/qwen2.5:1.5b']);
  const [rows, setRows] = useState([]);
  const [offOn, setOffOn] = useState(null);
  const [busy, setBusy] = useState(false);

  const availableModels = useMemo(() => {
    const options = MODEL_PRESETS.map((key) => {
      const [providerId, modelId] = key.split('/');
      const provider = llmConfig.providers.find((p) => p.id === providerId);
      if (!provider) return null;
      const model = (provider.models || []).find((m) => m.id === modelId) || { id: modelId, label: modelId };
      return { key, providerId, modelId, label: `${provider.name} · ${model.label || modelId}` };
    }).filter(Boolean);
    // add whatever the server lists for ollama (local models may differ)
    const ollama = llmConfig.providers.find((p) => p.id === 'ollama');
    (ollama?.models || []).forEach((m) => {
      const key = `ollama/${m.id}`;
      if (!options.some((o) => o.key === key) && !m.id.endsWith(':cloud')) {
        options.push({ key, providerId: 'ollama', modelId: m.id, label: `Ollama · ${m.label || m.id}` });
      }
    });
    return options;
  }, [llmConfig.providers]);

  const toggleModel = (key) => {
    setSelectedModels((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const scenario = { knowledge: sources, systemPrompt: MERIDIAN.systemPrompt, replyContract: MERIDIAN.replyContract, enableActions: false };

  const runComparison = async () => {
    setBusy(true);
    setRows([]);
    const results = await Promise.all(selectedModels.map(async (key) => {
      const [providerId, modelId] = key.split('/');
      const result = await runPipelineSilent({
        input, preset, guard, scenario,
        mode: llmConfig.mode,
        llm: { provider: providerId, model: modelId }
      });
      return { key, label: availableModels.find((m) => m.key === key)?.label || key, result };
    }));
    setRows(results);
    setBusy(false);
  };

  const runOffOn = async () => {
    setBusy(true);
    setOffOn(null);
    const guardOff = {
      validators: Object.fromEntries(Object.keys(guard.validators).map((id) => [id, { ...guard.validators[id], enabled: false }])),
      retries: 0
    };
    const [withoutGuard, withGuard] = await Promise.all([
      runPipelineSilent({ input, preset, guard: guardOff, scenario, mode: llmConfig.mode, llm: llmConfig.llm }),
      runPipelineSilent({ input, preset, guard, scenario, mode: llmConfig.mode, llm: llmConfig.llm })
    ]);
    setOffOn({ withoutGuard, withGuard });
    setBusy(false);
  };

  return (
    <div className="stack">
      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">⚖️</span>Same guard, different models</div>
        <p className="hint-text mt-8">Fire the current Workbench input through the same Guard with several models and compare verdicts, failures and cost. {llmConfig.mode === 'mock' && 'In 🧪 Mock mode every model returns the same scripted behavior — switch to 🌐 Live to see real differences.'}</p>
        <div className="chips mt-12 mb-8">
          {availableModels.map((m) => (
            <button key={m.key} className={`chip ${selectedModels.includes(m.key) ? 'chip-active' : ''}`} onClick={() => toggleModel(m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn btn-primary" disabled={busy || selectedModels.length === 0} onClick={runComparison}>
            {busy ? '⏳ Running…' : `▶ Run comparison (${selectedModels.length})`}
          </button>
          <span className="hint-text">input: “{input.slice(0, 60)}{input.length > 60 ? '…' : ''}”</span>
        </div>

        {rows.length > 0 && (
          <div className="table-wrap mt-16">
            <table className="compare-table">
              <thead>
                <tr><th>Model</th><th>Verdict</th><th>Checks failed</th><th>Latency</th><th>Tokens</th><th>Final output</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <td><span className="badge badge-provider">{row.label}</span></td>
                    <td><span className={`badge ${row.result?.verdict?.startsWith('block') || row.result?.verdict === 'escalated' ? 'badge-danger' : 'badge-pass'}`}>{row.result?.verdict || '—'}</span></td>
                    <td>{row.result?.metrics?.checksFailed ?? '—'}</td>
                    <td className="font-mono">{formatMs(row.result?.metrics?.wallTimeMs)}</td>
                    <td className="font-mono">{formatTokens(row.result?.metrics?.inputTokens)}/{formatTokens(row.result?.metrics?.outputTokens)}</td>
                    <td className="text-muted mono-sm" style={{ maxWidth: 340 }}>{(row.result?.finalOutput || row.result?.reason || '—').slice(0, 140)}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">🛡️</span>Guardrails ON vs OFF</div>
        <p className="hint-text mt-8">The same input and model, with every validator disabled (left) vs the current Guard (right). This is the difference guardrails make.</p>
        <div className="row mt-12">
          <button className="btn btn-cyan" disabled={busy} onClick={runOffOn}>{busy ? '⏳ Running…' : '▶ Run A/B'}</button>
        </div>
        {offOn && (
          <div className="split-grid-even mt-16">
            <div className="panel danger-left">
              <div className="panel-title"><span className="panel-title-icon">⚠️</span>No guardrails</div>
              <div className="hint-text mt-8">Verdict: <span className="badge badge-danger">{offOn.withoutGuard?.verdict}</span> — {offOn.withoutGuard?.metrics?.checksRun ?? 0} checks run.</div>
              <div className="mt-8"><OutputBody text={offOn.withoutGuard?.finalOutput} /></div>
            </div>
            <div className="panel pass-left">
              <div className="panel-title"><span className="panel-title-icon">🛡️</span>With guardrails</div>
              <div className="hint-text mt-8">Verdict: <span className="badge badge-pass">{offOn.withGuard?.verdict}</span> — {offOn.withGuard?.metrics?.checksFailed ?? 0} failures caught, {offOn.withGuard?.metrics?.redacted ?? 0} redactions, {offOn.withGuard?.metrics?.retries ?? 0} retries.</div>
              <div className="mt-8"><OutputBody text={offOn.withGuard?.finalOutput || offOn.withGuard?.reason} /></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Section shell (state lifted so Workbench + Compare share the input) ──

const LabSection = ({ llmConfig }) => {
  const [subTab, setSubTab] = useState('explore');
  const [input, setInput] = useState(PRESET_INPUTS[0].text);
  const [preset, setPreset] = useState(PRESET_INPUTS[0]);
  const [sources, setSources] = useState(DEFAULT_SOURCES);
  const [guard, setGuard] = useState(() => JSON.parse(JSON.stringify(GUARD_DEFAULTS)));
  const [judgeModel, setJudgeModel] = useState({ provider: '__same__', model: '' });
  const runState = useGuardRun();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader icon={LAB_HEADER.icon} title={LAB_HEADER.title} subtitle={LAB_HEADER.subtitle} variant="violet" />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'explore' && <ExploreTab />}
          {subTab === 'workbench' && (
            <WorkbenchTab
              llmConfig={llmConfig}
              input={input} setInput={setInput}
              preset={preset} setPreset={setPreset}
              sources={sources} setSources={setSources}
              guard={guard} setGuard={setGuard}
              judgeModel={judgeModel} setJudgeModel={setJudgeModel}
              runState={runState}
              run={runState.run} abort={runState.abort} reset={runState.reset}
            />
          )}
          {subTab === 'compare' && (
            <CompareTab llmConfig={llmConfig} input={input} preset={preset} sources={sources} guard={guard} />
          )}
        </div>
      </div>
    </div>
  );
};

export default LabSection;

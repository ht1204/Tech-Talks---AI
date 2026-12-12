/**
 * PatternsSection Component
 * Tab 2: the 8 agentic design patterns — Explorer (learn), Lab (run live
 * with diagram + trace) and Compare (decision matrix).
 */

import { useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import PatternDiagram from '../components/PatternDiagram.jsx';
import ExecutionTrace from '../components/ExecutionTrace.jsx';
import MetricsBar from '../components/MetricsBar.jsx';
import { PATTERNS, PATTERN_COMPARISON, PATTERNS_HEADER, getPattern } from '../constants/patternsConstants.js';
import { usePatternRunner } from '../hooks/usePatternRunner.js';
import { formatMessage } from '../utils/formatters.js';

const SUBTABS = [
  { id: 'explorer', icon: '📚', label: 'Pattern Explorer' },
  { id: 'lab', icon: '🧪', label: 'Pattern Lab' },
  { id: 'compare', icon: '⚖️', label: 'Compare' }
];

const PatternChips = ({ selected, onSelect }) => (
  <div className="chips mb-16">
    {PATTERNS.map((pattern) => (
      <button
        key={pattern.id}
        className={`chip ${selected === pattern.id ? 'chip-active' : ''}`}
        onClick={() => onSelect(pattern.id)}
      >
        <span>{pattern.icon}</span> {pattern.name}
      </button>
    ))}
  </div>
);

const ExplorerTab = () => {
  const [selected, setSelected] = useState('single');
  const pattern = getPattern(selected);

  return (
    <div>
      <PatternChips selected={selected} onSelect={setSelected} />

      <div className="panel mb-16">
        <div className="row-between mb-8">
          <div className="row">
            <span style={{ fontSize: 26 }}>{pattern.icon}</span>
            <div>
              <h3>{pattern.name}</h3>
              <span className="hint-text">{pattern.tagline}</span>
            </div>
          </div>
        </div>
        <div className="split-grid">
          <PatternDiagram spec={pattern.diagram} />
          <div className="stack-sm">
            <p><strong className="text-accent">What it is.</strong> {pattern.concept.what}</p>
            <p><strong className="text-accent">Why it helps.</strong> {pattern.concept.why}</p>
            <p><strong className="text-accent">When to use it.</strong> {pattern.concept.when}</p>
            <p><strong className="text-accent">How to build it.</strong> {pattern.concept.how}</p>
          </div>
        </div>
      </div>

      <div className="split-grid mb-16">
        <div className="panel">
          <h3 className="mb-12" style={{ color: 'var(--accent-text)' }}>💪 Strengths</h3>
          <div className="stack-sm">
            {pattern.strengths.map((s) => (
              <div key={s} className="md-body md-list-item"><span>{s}</span></div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3 className="mb-12" style={{ color: 'var(--amber-text)' }}>⚠️ Trade-offs</h3>
          <div className="stack-sm">
            {pattern.tradeoffs.map((t) => (
              <div key={t} className="md-body md-list-item"><span>{t}</span></div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel mb-16">
        <h3 className="mb-12">🏭 Blueprint for AI engineers</h3>
        <pre className="mono">{pattern.blueprint}</pre>
      </div>

      <div className="panel">
        <h3 className="mb-12">📍 Production use cases</h3>
        <div className="chips">
          {pattern.useCases.map((useCase) => (
            <span key={useCase} className="badge badge-muted">{useCase}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

const LabTab = ({ llmConfig }) => {
  const [selected, setSelected] = useState('single');
  const [input, setInput] = useState(PATTERNS[0].presets[0]);
  const pattern = getPattern(selected);
  const runner = usePatternRunner();
  const { mode, llm, keyConfigured, providerInfo } = llmConfig;

  const selectPattern = (id) => {
    setSelected(id);
    const next = getPattern(id);
    setInput(next.presets[0]);
    runner.reset();
  };

  const run = () => {
    if (!input.trim() || runner.status === 'running') return;
    runner.run(selected, input, mode, llm);
  };

  const running = runner.status === 'running';

  return (
    <div>
      <PatternChips selected={selected} onSelect={selectPattern} />

      <div className="split-grid">
        <div className="stack">
          <div className="panel stack-sm">
            <div className="field">
              <label className="label">Task input for the {pattern.name}</label>
              <textarea
                className="textarea"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={running}
              />
            </div>
            <div className="chips">
              {pattern.presets.map((preset, idx) => (
                <button key={idx} className="chip" onClick={() => setInput(preset)} disabled={running}>
                  preset {idx + 1}
                </button>
              ))}
            </div>
            <div className="row mt-8">
              <button className="btn btn-primary" onClick={run} disabled={running || !input.trim()}>
                {running ? '⏳ Running…' : `▶ Run ${pattern.name}`}
              </button>
              {running && (
                <button className="btn btn-danger" onClick={runner.cancel}>■ Stop</button>
              )}
            </div>
            <p className="hint-text">
              {mode === 'live'
                ? `🌐 Live: every step calls ${providerInfo?.name} / ${llm.model} through the proxy server.`
                : '🧪 Mock: deterministic simulation of every step - no API key needed, ideal for rehearsal.'}
              {mode === 'live' && !keyConfigured && ' ⚠️ The provider key is missing on the server - add it to .env.'}
            </p>
          </div>

          <div className="panel">
            <span className="label">Flow diagram</span>
            <div className="mt-8">
              <PatternDiagram
                spec={pattern.diagram}
                activeNodeIds={runner.activeNodeIds}
                completedNodeIds={runner.completedNodeIds}
              />
            </div>
            <p className="hint-text mt-8">Nodes light up as steps start and complete during the run.</p>
          </div>

          <MetricsBar metrics={runner.metrics} mode={mode} provider={llm.provider} model={llm.model} />
        </div>

        <div className="stack">
          {runner.finalOutput && (
            <div className="panel" style={{ borderLeft: '3px solid var(--accent-bright)' }}>
              <h3 className="mb-8">🏁 Final output</h3>
              <div className="md-body" dangerouslySetInnerHTML={{ __html: formatMessage(runner.finalOutput) }} />
            </div>
          )}
          {runner.status === 'stopped' && (
            <div className="trace-gate gate-failed">■ <div><strong>Stopped</strong> — the run was cancelled.</div></div>
          )}
          <div>
            <span className="label">Execution trace</span>
            <div className="mt-8">
              <ExecutionTrace
                entries={runner.entries}
                status={runner.status}
                emptyHint={`Run the ${pattern.name} to watch each step, prompt and result appear here.`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CompareTab = () => {
  const patternById = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

  return (
    <div className="stack">
      <p className="hint-text">
        Latency and cost are qualitative. "Determinism" = how predictable the path is; "Autonomy" = how much the model (vs your code) decides the next step.
      </p>
      <div className="table-wrap">
        <table className="compare-table">
          <thead>
            <tr>
              {PATTERN_COMPARISON.columns.map((col) => <th key={col}>{col}</th>)}
            </tr>
          </thead>
          <tbody>
            {PATTERN_COMPARISON.rows.map((row) => {
              const pattern = patternById[row.id];
              return (
                <tr key={row.id}>
                  <td>{pattern?.icon} {pattern?.name || row.id}</td>
                  <td>{row.latency}</td>
                  <td>{row.cost}</td>
                  <td>{row.determinism}</td>
                  <td>{row.autonomy}</td>
                  <td>{row.bestFor}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h3 className="mb-12">🧭 Rules of thumb</h3>
        <div className="stack-sm">
          <div className="md-body md-list-item"><span>Start with the simplest pattern that could work — move up only when it fails.</span></div>
          <div className="md-body md-list-item"><span>Prompt chaining and routing are workflows: predictable, testable, cheap.</span></div>
          <div className="md-body md-list-item"><span>Parallelization buys speed; orchestrator-worker buys adaptability; reflection buys quality.</span></div>
          <div className="md-body md-list-item"><span>ReAct is the default loop shape whenever the agent must use tools.</span></div>
        </div>
      </div>
    </div>
  );
};

const PatternsSection = ({ llmConfig }) => {
  const [subTab, setSubTab] = useState('explorer');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader title={PATTERNS_HEADER.title} subtitle={PATTERNS_HEADER.subtitle} />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'explorer' && <ExplorerTab />}
          {subTab === 'lab' && <LabTab llmConfig={llmConfig} />}
          {subTab === 'compare' && <CompareTab />}
        </div>
      </div>
    </div>
  );
};

export default PatternsSection;

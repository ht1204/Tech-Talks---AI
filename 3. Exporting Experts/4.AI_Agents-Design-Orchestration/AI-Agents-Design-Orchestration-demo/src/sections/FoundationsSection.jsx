/**
 * FoundationsSection Component
 * Tab 1: agent design foundations (Model + Tools + Instructions, the
 * autonomy spectrum, when to build an agent) and a live multi-LLM sandbox.
 */

import { useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import {
  AGENT_PILLARS,
  AUTONOMY_SPECTRUM,
  WHEN_TO_BUILD,
  WHEN_NOT_TO_BUILD,
  AUTONOMY_QUOTE,
  MODEL_OPTIMIZATION,
  MODEL_MATCHING,
  SANDBOX_PROMPTS,
  FOUNDATIONS_HEADER
} from '../constants/foundationsConstants.js';
import { completeLLM } from '../services/llmService.js';
import { formatMessage } from '../utils/formatters.js';
import { formatMs } from '../utils/metrics.js';

const SUBTABS = [
  { id: 'learn', icon: '📚', label: 'Learn' },
  { id: 'sandbox', icon: '⚡', label: 'Model Sandbox' }
];

const LearnTab = () => (
  <div className="stack">
    <h3 className="subheading">🧱 The three pillars of every agent</h3>
    <div className="card-grid">
      {AGENT_PILLARS.map((pillar) => (
        <div key={pillar.title} className="panel accent-left">
          <div className="icon-card">
            <span className="icon-card-icon">{pillar.icon}</span>
            <div>
              <h3>{pillar.title} <span className="hint-text">· {pillar.subtitle}</span></h3>
              <p>{pillar.text}</p>
              <pre className="mono mono-sm mt-8">{pillar.example}</pre>
            </div>
          </div>
        </div>
      ))}
    </div>

    <h3 className="subheading">📊 The autonomy spectrum — how much agency do you need?</h3>
    <div className="card-grid">
      {AUTONOMY_SPECTRUM.map((item, idx) => (
        <div key={item.name} className="panel">
          <div className="row-between mb-8">
            <div className="row">
              <span style={{ fontSize: 24 }}>{item.icon}</span>
              <strong>{item.name}</strong>
            </div>
            <span className="badge badge-muted">step {idx + 1}</span>
          </div>
          <p>{item.text}</p>
          <p className="hint-text mt-8"><strong>Use when:</strong> {item.when}</p>
        </div>
      ))}
    </div>

    <h3 className="subheading">✅ When you SHOULD build an agent</h3>
    <div className="card-grid">
      {WHEN_TO_BUILD.map((item) => (
        <div key={item.title} className="panel">
          <div className="icon-card">
            <span className="icon-card-icon">{item.icon}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>

    <div className="panel" style={{ borderLeft: '3px solid var(--danger)' }}>
      <h3 className="text-danger mb-8">🛑 When you should NOT build an agent</h3>
      <p className="mb-12" style={{ fontStyle: 'italic', color: 'var(--amber-text)' }}>“{AUTONOMY_QUOTE.text}” — {AUTONOMY_QUOTE.author}</p>
      <ul style={{ margin: 0, paddingLeft: 4, listStyle: 'none' }}>
        {WHEN_NOT_TO_BUILD.map((rule) => (
          <li key={rule} className="md-list-item" style={{ padding: '3px 0' }}>
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </div>

    <h3 className="subheading">🧠 Selecting a model — the 3-step optimization framework</h3>
    <div className="card-grid">
      {MODEL_OPTIMIZATION.map((step) => (
        <div key={step.step} className="panel">
          <div className="icon-card">
            <span className="icon-card-icon">{step.icon}</span>
            <div>
              <h3>{step.step}</h3>
              <p className="hint-text mb-8">{step.title}</p>
              <p>{step.text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>

    <h3 className="subheading">🎯 Matching models to tasks (across Claude / OpenAI / GLM / DeepSeek)</h3>
    <div className="card-grid">
      {MODEL_MATCHING.map((match) => (
        <div key={match.task} className="panel">
          <div className="row mb-8">
            <span style={{ fontSize: 20 }}>{match.icon}</span>
            <strong>{match.task}</strong>
          </div>
          <p><code className="code-inline">{match.suggestion}</code></p>
          <p className="hint-text mt-8">{match.reason}</p>
        </div>
      ))}
    </div>
  </div>
);

const SandboxResult = ({ result }) => (
  <div className="panel">
    <div className="row-between mb-8">
      <div className="row">
        <span className="badge badge-provider">{result.provider} · {result.model}</span>
        {result.latencyMs != null && <span className="badge badge-muted">{formatMs(result.latencyMs)}</span>}
        {result.usage && <span className="badge badge-muted">{result.usage.inputTokens + result.usage.outputTokens} tok</span>}
      </div>
      {result.error && <span className="badge badge-danger">error</span>}
    </div>
    {result.error ? (
      <p className="error-text">{result.error}</p>
    ) : (
      <div className="md-body" dangerouslySetInnerHTML={{ __html: formatMessage(result.text) }} />
    )}
    {result.reasoning && (
      <div className="mt-12">
        <span className="label">Reasoning trace</span>
        <div className="trace-reasoning mt-8">{result.reasoning}</div>
      </div>
    )}
  </div>
);

const SandboxTab = ({ llmConfig }) => {
  const [prompt, setPrompt] = useState(SANDBOX_PROMPTS[0]);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  const { mode, llm, providers, keyConfigured } = llmConfig;

  const runOne = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setResults([]);
    try {
      const result = await completeLLM({ provider: llm.provider, model: llm.model, prompt, maxTokens: 600 });
      setResults([{ provider: result.provider, model: result.model, text: result.text, reasoning: result.reasoning, usage: result.usage, latencyMs: result.latencyMs }]);
    } catch (error) {
      setResults([{ provider: llm.provider, model: llm.model, error: error.message }]);
    } finally {
      setBusy(false);
    }
  };

  const runAll = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setResults([]);
    const configured = providers.filter((p) => p.keyConfigured);
    if (configured.length === 0) {
      setResults([{ provider: 'all', error: 'No provider keys are configured on the server. Add your keys to .env and restart.' }]);
      setBusy(false);
      return;
    }
    const settled = await Promise.all(configured.map(async (p) => {
      try {
        const result = await completeLLM({ provider: p.id, model: p.defaultModel, prompt, maxTokens: 600 });
        return { provider: result.provider, model: result.model, text: result.text, reasoning: result.reasoning, usage: result.usage, latencyMs: result.latencyMs };
      } catch (error) {
        return { provider: p.id, model: p.defaultModel, error: error.message };
      }
    }));
    setResults(settled);
    setBusy(false);
  };

  return (
    <div className="split-grid">
      <div className="stack">
        <div className="panel stack-sm">
          <div className="field">
            <label className="label">Test prompt</label>
            <textarea
              className="textarea"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask every provider the same question and compare quality, latency and tokens…"
            />
          </div>
          <div className="chips">
            {SANDBOX_PROMPTS.map((preset, idx) => (
              <button key={idx} className="chip" onClick={() => setPrompt(preset)}>preset {idx + 1}</button>
            ))}
          </div>
        </div>

        <div className="panel stack-sm">
          <div className="row">
            <button className="btn btn-primary" onClick={runOne} disabled={busy || mode !== 'live' || !prompt.trim()}>
              {busy ? '⏳ Running…' : `▶ Ask ${llmConfig.providerInfo?.name || ''}`}
            </button>
            <button className="btn btn-cyan" onClick={runAll} disabled={busy || mode !== 'live' || !prompt.trim()}>
              ⚡ Ask all providers
            </button>
          </div>
          {mode !== 'live' ? (
            <p className="hint-text">The sandbox makes real API calls — switch the global mode to <strong>🌐 Live LLM</strong> in the top bar to enable it.</p>
          ) : !keyConfigured ? (
            <p className="hint-text">⚠️ The selected provider has no API key configured on the server (check <code className="code-inline">.env</code>).</p>
          ) : (
            <p className="hint-text">Runs through the proxy server → <code className="code-inline">{llm.provider}/{llm.model}</code></p>
          )}
        </div>

        <div className="panel">
          <span className="label">Server key status</span>
          <div className="stack-sm mt-8">
            {providers.map((p) => (
              <div key={p.id} className="row-between">
                <span className="row">
                  <span className={`key-dot ${p.keyConfigured ? 'key-ok' : 'key-missing'}`} />
                  <strong>{p.name}</strong>
                  <span className="hint-text">default: {p.defaultModel}</span>
                </span>
                <span className={`badge ${p.keyConfigured ? 'badge-provider' : 'badge-danger'}`}>
                  {p.keyConfigured ? 'key configured' : 'key missing'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stack">
        {results.length === 0 && !busy && (
          <div className="empty-state">
            <div className="empty-icon">⚡</div>
            Run a prompt to compare responses, latency and token usage across providers.
          </div>
        )}
        {busy && <div className="empty-state"><span className="spin">⏳</span> Calling providers…</div>}
        {results.map((result, idx) => <SandboxResult key={idx} result={result} />)}
      </div>
    </div>
  );
};

const FoundationsSection = ({ llmConfig }) => {
  const [subTab, setSubTab] = useState('learn');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader title={FOUNDATIONS_HEADER.title} subtitle={FOUNDATIONS_HEADER.subtitle} />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'learn' && <LearnTab />}
          {subTab === 'sandbox' && <SandboxTab llmConfig={llmConfig} />}
        </div>
      </div>
    </div>
  );
};

export default FoundationsSection;

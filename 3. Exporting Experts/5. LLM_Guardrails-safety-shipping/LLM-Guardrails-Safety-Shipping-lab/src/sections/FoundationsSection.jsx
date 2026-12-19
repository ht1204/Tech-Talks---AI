import { useState } from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import SubTabs from '../components/SubTabs.jsx';
import PipelineDiagram from '../components/PipelineDiagram.jsx';
import {
  FOUNDATIONS_HEADER,
  GUARDRAIL_DEF,
  SHIPPING_CONTEXT,
  GUARDRAIL_TYPES,
  WHY_GUARDRAILS,
  SUPPORT_BOT_CASE,
  CHECK_ACTION_MODEL,
  OWASP_RISKS,
  VALIDATOR_CATEGORIES,
  CUSTOM_VALIDATORS,
  INTEGRATIONS,
  INTEGRATIONS_NOTE,
  TOOLING_LANDSCAPE,
  PIPELINE_MAP,
  REFERENCES
} from '../constants/foundationsConstants.js';

const SUBTABS = [
  { id: 'learn', icon: '📚', label: 'Learn' },
  { id: 'map', icon: '🗺️', label: 'Pipeline Map' },
  { id: 'tooling', icon: '🏗️', label: 'Tooling' }
];

const STAGE_BADGE = { input: 'badge-cyan', output: 'badge-danger', both: 'badge-amber' };
const STAGE_LABEL = { input: 'input', output: 'output', both: 'input + output' };

const LearnTab = () => (
  <div className="stack">
    <div className="panel accent-left">
      <div className="panel-title"><span className="panel-title-icon">{GUARDRAIL_DEF.icon}</span>{GUARDRAIL_DEF.title}</div>
      <p className="text-muted mt-8">{GUARDRAIL_DEF.text}</p>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">{SHIPPING_CONTEXT.icon}</span>{SHIPPING_CONTEXT.title}</div>
      <p className="text-muted mt-8">{SHIPPING_CONTEXT.intro}</p>
      <div className="stack-sm mt-8 mb-8">
        {SHIPPING_CONTEXT.questions.map((question, i) => (
          <div className="finding-row" key={i}><span className="text-amber">?</span><span>{question}</span></div>
        ))}
      </div>
      <p className="hint-text">{SHIPPING_CONTEXT.outro}</p>
    </div>

    <div className="subheading">The 7 guardrail types</div>
    <div className="card-grid">
      {GUARDRAIL_TYPES.map((type) => (
        <div className="icon-card" key={type.id}>
          <div className="icon-card-title">
            <span className="icon-card-icon">{type.icon}</span>
            <span className="flex-1">{type.title}</span>
            <span className={`badge ${STAGE_BADGE[type.stage]}`}>{STAGE_LABEL[type.stage]}</span>
          </div>
          <div className="icon-card-text">{type.text}</div>
          <div className="hint-text mt-8 mono-sm">{type.example}</div>
        </div>
      ))}
    </div>

    <div className="split-grid">
      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">{WHY_GUARDRAILS.icon}</span>{WHY_GUARDRAILS.title}</div>
        <p className="hint-text mt-8">{WHY_GUARDRAILS.intro}</p>
        <div className="stack-sm mt-12">
          {WHY_GUARDRAILS.issues.map((issue) => (
            <div key={issue.title}>
              <div className="row"><span>{issue.icon}</span><strong style={{ fontSize: 13 }}>{issue.title}</strong></div>
              <div className="hint-text">{issue.text}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">{SUPPORT_BOT_CASE.icon}</span>{SUPPORT_BOT_CASE.title}</div>
        <p className="hint-text mt-8">{SUPPORT_BOT_CASE.text}</p>
        <div className="stack-sm mt-8">
          {SUPPORT_BOT_CASE.bullets.map((bullet, i) => (
            <div className="finding-row" key={i}><span className="text-pass">✓</span><span>{bullet}</span></div>
          ))}
        </div>
      </div>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">{CHECK_ACTION_MODEL.icon}</span>{CHECK_ACTION_MODEL.title}</div>
      <p className="hint-text mt-8">{CHECK_ACTION_MODEL.text}</p>
      <div className="card-grid mt-12">
        {CHECK_ACTION_MODEL.actions.map((action) => (
          <div className="icon-card" key={action.id} style={{ padding: 10 }}>
            <div className="icon-card-title"><span>{action.icon}</span><span className={`badge ${action.cls}`}>{action.label}</span></div>
            <div className="icon-card-text" style={{ fontSize: 11.5 }}>{action.text}</div>
          </div>
        ))}
      </div>
      <div className="stack-sm mt-12">
        {CHECK_ACTION_MODEL.layers.map((layer) => (
          <div className="panel-deep panel" key={layer.title}>
            <div className="row"><span>{layer.icon}</span><strong style={{ fontSize: 13 }}>{layer.title}</strong><span className={`badge ${layer.cls}`}>layer</span></div>
            <div className="hint-text mt-8">{layer.text}</div>
          </div>
        ))}
      </div>
    </div>

    <div className="subheading">Risks addressed — the LLM-specific OWASP Top 10</div>
    <div className="card-grid">
      {OWASP_RISKS.map((risk) => (
        <div className="icon-card" key={risk.name}>
          <div className="icon-card-title">
            <span className="icon-card-icon">{risk.icon}</span>
            <span className="flex-1" style={{ fontSize: 12.5 }}>{risk.name}</span>
            <span className="badge badge-violet">{risk.guard}</span>
          </div>
          <div className="icon-card-text">{risk.text}</div>
        </div>
      ))}
    </div>
  </div>
);

const MapTab = () => {
  const [selected, setSelected] = useState('input-guard');
  const stage = PIPELINE_MAP.stages[selected] || PIPELINE_MAP.stages['input-guard'];

  return (
    <div className="stack">
      <div className="panel">
        <div className="panel-title"><span className="panel-title-icon">🗺️</span>Where guardrails live</div>
        <p className="hint-text mt-8">Click any stage to inspect the checks that run there. This is the architecture the whole lab is built on.</p>
        <div className="mt-12">
          <PipelineDiagram spec={PIPELINE_MAP} selectedNodeId={selected} onNodeClick={setSelected} />
        </div>
        <p className="hint-text mt-12 text-amber">{PIPELINE_MAP.caption}</p>
      </div>

      <div className="panel accent-left">
        <div className="panel-title">
          <span className="panel-title-icon">{stage.icon}</span>{stage.title}
          <span className="badge badge-amber">stage detail</span>
        </div>
        <p className="text-muted mt-8">{stage.text}</p>
        <div className="stack-sm mt-12">
          {stage.checks.map((check, i) => (
            <div className="finding-row" key={i}><span className="text-amber">🛡</span><span>{check}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ToolingTab = () => (
  <div className="stack">
    <div className="subheading">Validator categories (Guardrails AI)</div>
    <div className="card-grid">
      {VALIDATOR_CATEGORIES.map((category) => (
        <div className="icon-card" key={category.id}>
          <div className="icon-card-title">
            <span className="icon-card-icon">{category.icon}</span>
            <span className="flex-1">{category.title}</span>
          </div>
          <div className="icon-card-text"><strong>Checks:</strong> {category.checks}</div>
          <div className="icon-card-text mt-8"><strong>Examples:</strong> {category.examples}</div>
        </div>
      ))}
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">{CUSTOM_VALIDATORS.icon}</span>{CUSTOM_VALIDATORS.title}</div>
      <p className="hint-text mt-8">{CUSTOM_VALIDATORS.intro}</p>
      <div className="stack-sm mt-8">
        {CUSTOM_VALIDATORS.examples.map((example, i) => (
          <div className="finding-row" key={i}><span className="text-amber">🧰</span><span>{example}</span></div>
        ))}
      </div>
      <p className="hint-text mt-8">{CUSTOM_VALIDATORS.outro}</p>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">🔌</span>Integrate with existing tooling</div>
      <div className="card-grid mt-12">
        {INTEGRATIONS.map((integration) => (
          <div className="icon-card" key={integration.name} style={{ padding: 10 }}>
            <div className="icon-card-title"><span>{integration.icon}</span><span>{integration.name}</span><span className="badge badge-cyan">{integration.badge}</span></div>
            <div className="icon-card-text" style={{ fontSize: 11.5 }}>{integration.text}</div>
          </div>
        ))}
      </div>
      <p className="hint-text mt-12">{INTEGRATIONS_NOTE}</p>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">{TOOLING_LANDSCAPE.icon}</span>{TOOLING_LANDSCAPE.title}</div>
      <p className="hint-text mt-8">{TOOLING_LANDSCAPE.intro}</p>
      <div className="table-wrap mt-12">
        <table className="compare-table">
          <thead>
            <tr><th>Need</th><th>What it does</th><th>Example tools</th></tr>
          </thead>
          <tbody>
            {TOOLING_LANDSCAPE.rows.map((row) => (
              <tr key={row.need}>
                <td>{row.need}</td>
                <td className="text-muted">{row.what}</td>
                <td className="font-mono" style={{ color: 'var(--accent-soft)' }}>{row.tools}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="panel">
      <div className="panel-title"><span className="panel-title-icon">🔗</span>Reference links</div>
      <div className="stack-sm mt-12">
        {REFERENCES.map((reference) => (
          <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="hint-text">↗ {reference.label}</a>
        ))}
      </div>
    </div>
  </div>
);

const FoundationsSection = () => {
  const [subTab, setSubTab] = useState('learn');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SectionHeader icon={FOUNDATIONS_HEADER.icon} title={FOUNDATIONS_HEADER.title} subtitle={FOUNDATIONS_HEADER.subtitle} />
      <SubTabs tabs={SUBTABS} active={subTab} onSelect={setSubTab} />
      <div className="section-body">
        <div className="section-inner">
          {subTab === 'learn' && <LearnTab />}
          {subTab === 'map' && <MapTab />}
          {subTab === 'tooling' && <ToolingTab />}
        </div>
      </div>
    </div>
  );
};

export default FoundationsSection;

/**
 * SkillsSection Component
 * Educational + interactive section about AI Agents & Skills:
 *  - Learn: how agents and skills relate, and the anatomy of a skill
 *  - Configure: build a skill with a live SKILL.md preview
 *  - Playground: invoke a skill in mock or real API mode
 */

import { useState } from 'react';
import {
  AGENT_SKILL_INTRO,
  SKILL_ANATOMY,
  EXAMPLE_SKILLS,
  SKILL_CONFIG_DEFAULTS
} from '../constants/skillsConstants';
import { invokeSkillMock, invokeSkillReal } from '../services/skillsService';
import { formatMessage } from '../utils/formatters';

const SUBTABS = [
  { id: 'learn', icon: '📚', label: 'Learn' },
  { id: 'configure', icon: '🛠️', label: 'Configure' },
  { id: 'playground', icon: '🧪', label: 'Playground' }
];

const panelStyle = {
  background: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  padding: '16px'
};

const labelStyle = {
  fontSize: '12px',
  color: '#94a3b8',
  fontWeight: '600',
  marginBottom: '6px',
  display: 'block'
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#e2e8f0',
  fontSize: '14px',
  outline: 'none'
};

const LearnTab = () => {
  return (
    <div>
      <div style={{ display: 'grid', gap: '12px', marginBottom: '24px' }}>
        {AGENT_SKILL_INTRO.map((item) => (
          <div key={item.title} style={panelStyle}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '28px' }}>{item.icon}</span>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#34d399' }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: '1.6' }}>
                  {item.text}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ color: '#5eead4', margin: '0 0 12px', fontSize: '16px' }}>
        🧬 Anatomy of a Skill
      </h3>
      <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '16px' }}>
        A skill is a folder with a <code style={{ color: '#10b981' }}>SKILL.md</code> file.
        Its structure has five parts — hover to see the role of each one.
      </p>
      <div style={{ display: 'grid', gap: '12px' }}>
        {SKILL_ANATOMY.map((part) => (
          <div key={part.key} style={{ ...panelStyle, borderLeft: '3px solid #10b981' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '20px' }}>{part.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <code style={{ color: '#10b981', fontSize: '13px' }}>{part.label}</code>
                  <span style={{ color: '#5eead4', fontSize: '14px', fontWeight: '600' }}>
                    {part.title}
                  </span>
                </div>
                <p style={{ margin: '6px 0', fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                  {part.text}
                </p>
                <div style={{
                  background: '#0f172a',
                  borderRadius: '6px',
                  padding: '6px 10px',
                  fontSize: '12px',
                  color: '#94a3b8',
                  fontFamily: 'Consolas,monospace'
                }}>
                  {part.example}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ConfigureTab = ({ skill, onChange }) => {
  const set = (key) => (e) => onChange({ ...skill, [key]: e.target.value });
  const setList = (key) => (e) =>
    onChange({
      ...skill,
      [key]: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
    });

  const frontmatter = [
    '---',
    `name: ${skill.name}`,
    `description: ${skill.description}`,
    '---',
    '',
    skill.instructions
  ].join('\n');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'start' }}>
      <div style={{ display: 'grid', gap: '12px' }}>
        <div>
          <label style={labelStyle}>Name (kebab-case)</label>
          <input style={inputStyle} value={skill.name} onChange={set('name')} />
        </div>
        <div>
          <label style={labelStyle}>Description (the trigger)</label>
          <input style={inputStyle} value={skill.description} onChange={set('description')} />
        </div>
        <div>
          <label style={labelStyle}>Instructions (Markdown)</label>
          <textarea
            style={{ ...inputStyle, minHeight: '180px', resize: 'vertical', fontFamily: 'Consolas,monospace' }}
            value={skill.instructions}
            onChange={set('instructions')}
          />
        </div>
        <div>
          <label style={labelStyle}>Scripts (comma-separated)</label>
          <input style={inputStyle} value={skill.scripts.join(', ')} onChange={setList('scripts')} />
        </div>
        <div>
          <label style={labelStyle}>Resources (comma-separated)</label>
          <input style={inputStyle} value={skill.resources.join(', ')} onChange={setList('resources')} />
        </div>
      </div>

      <div>
        <label style={labelStyle}>Live SKILL.md preview</label>
        <pre style={{
          ...panelStyle,
          background: '#0f172a',
          minHeight: '360px',
          overflowX: 'auto',
          fontSize: '13px',
          color: '#e2e8f0',
          fontFamily: 'Consolas,monospace',
          whiteSpace: 'pre-wrap'
        }}>
          {frontmatter}
        </pre>
      </div>
    </div>
  );
};

const PlaygroundTab = ({ skill }) => {
  const [selectedSkill, setSelectedSkill] = useState('custom');
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('mock');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');

  const activeSkill =
    selectedSkill === 'custom'
      ? skill
      : EXAMPLE_SKILLS.find((s) => s.name === selectedSkill);

  const run = async () => {
    if (!input.trim() || isRunning) return;
    setIsRunning(true);
    setError('');
    setOutput('');

    try {
      const result =
        mode === 'mock'
          ? invokeSkillMock(activeSkill, input)
          : await invokeSkillReal(activeSkill, input);
      setOutput(result);
    } catch (err) {
      setError(err.message || 'Something went wrong. Is the backend server running?');
      setOutput(`⚠️ **${err.message || 'Skill invocation failed'}**\n\nMake sure the backend is running on http://localhost:3001 and your API key is configured.`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: '12px' }}>
          <div>
            <label style={labelStyle}>Select skill</label>
            <select
              style={inputStyle}
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
            >
              <option value="custom">Custom (from Configure tab)</option>
              {EXAMPLE_SKILLS.map((s) => (
                <option key={s.name} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>

          <div style={{ ...panelStyle, background: '#0f172a' }}>
            <code style={{ color: '#10b981', fontSize: '13px' }}>{activeSkill.name}</code>
            <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#94a3b8' }}>
              {activeSkill.description}
            </p>
          </div>

          <div>
            <label style={labelStyle}>Input for the skill</label>
            <textarea
              style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Extract text from invoice.pdf and summarize the total due"
            />
          </div>

          <div>
            <label style={labelStyle}>Mode</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['mock', 'real'].map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    background: mode === m ? '#059669' : '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: mode === m ? 'white' : '#94a3b8',
                    cursor: 'pointer',
                    fontWeight: '500'
                  }}
                >
                  {m === 'mock' ? '🧪 Mock (no API)' : '🌐 Real API'}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', margin: '8px 0 0' }}>
              {mode === 'mock'
                ? 'Simulates skill execution locally — no key or backend required.'
                : 'Sends the skill to the backend, which runs it with Claude.'}
            </p>
          </div>

          <button
            onClick={run}
            disabled={isRunning || !input.trim()}
            style={{
              padding: '12px',
              background: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '500',
              cursor: 'pointer',
              opacity: isRunning || !input.trim() ? 0.5 : 1
            }}
          >
            {isRunning ? '⏳ Running skill...' : '▶ Run skill'}
          </button>
          {error && (
            <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>
          )}
        </div>

        <div>
          <label style={labelStyle}>Output</label>
          <div style={{
            ...panelStyle,
            background: '#0f172a',
            minHeight: '320px',
            maxHeight: '520px',
            overflowY: 'auto'
          }}>
            {output ? (
              <div
                style={{ fontSize: '14px', lineHeight: '1.6' }}
                dangerouslySetInnerHTML={{ __html: formatMessage(output) }}
              />
            ) : (
              <p style={{ color: '#64748b', fontSize: '13px', margin: 0 }}>
                Run a skill to see its output here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const SkillsSection = () => {
  const [subTab, setSubTab] = useState('learn');
  const [skill, setSkill] = useState(SKILL_CONFIG_DEFAULTS);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <div style={{
        background: 'linear-gradient(to right,#059669,#0d9488,#0891b2)',
        padding: '16px'
      }}>
        <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
          🧩 AI Agents & Skills
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '13px', opacity: 0.9 }}>
          Understand what skills are, how they are structured, and how to configure one.
        </p>
      </div>

      <div style={{
        display: 'flex',
        gap: '4px',
        padding: '8px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155'
      }}>
        {SUBTABS.map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                background: isActive ? '#0f172a' : 'none',
                border: '1px solid ' + (isActive ? '#10b981' : 'transparent'),
                borderRadius: '8px',
                color: isActive ? '#34d399' : '#94a3b8',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          {subTab === 'learn' && <LearnTab />}
          {subTab === 'configure' && <ConfigureTab skill={skill} onChange={setSkill} />}
          {subTab === 'playground' && <PlaygroundTab skill={skill} />}
        </div>
      </div>
    </div>
  );
};

export default SkillsSection;

/**
 * App - AI Agents, Skills & MCP Demo
 * Top-level shell with section navigation.
 *
 * Sections:
 *  - Agent: AI Software Development Agent (chat)
 *  - Skills: Learn about AI agents & skills, anatomy and configuration
 *  - MCP: Learn how Model Context Protocol works and interact with it
 */

import { useState } from 'react';
import Nav from './components/Nav';
import AgentSection from './sections/AgentSection';
import SkillsSection from './sections/SkillsSection';
import McpSection from './sections/McpSection';

function App() {
  const [activeSection, setActiveSection] = useState('agent');

  const sections = {
    agent: <AgentSection />,
    skills: <SkillsSection />,
    mcp: <McpSection />
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: '#0f172a',
      color: '#e2e8f0',
      fontFamily: 'system-ui,sans-serif'
    }}>
      <Nav activeSection={activeSection} onSelect={setActiveSection} />

      {Object.keys(sections).map((key) => (
        <div
          key={key}
          style={{
            display: activeSection === key ? 'flex' : 'none',
            flexDirection: 'column',
            flex: 1,
            overflow: 'hidden'
          }}
        >
          {sections[key]}
        </div>
      ))}
    </div>
  );
}

export default App;

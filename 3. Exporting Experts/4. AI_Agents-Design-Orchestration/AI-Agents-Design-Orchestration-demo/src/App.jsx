/**
 * App - AI Agents: Design & Orchestration demo
 * Top-level shell with section navigation and the global LLM configuration.
 *
 * Sections:
 *  - Foundations: agent design pillars, autonomy spectrum, model sandbox
 *  - Patterns: the 8 agentic design patterns (explorer, lab, compare)
 *  - Orchestration: concepts, configuration and the interactive simulator
 */

import { useState } from 'react';
import Nav from './components/Nav.jsx';
import Footer from './components/Footer.jsx';
import FoundationsSection from './sections/FoundationsSection.jsx';
import PatternsSection from './sections/PatternsSection.jsx';
import OrchestrationSection from './sections/OrchestrationSection.jsx';
import { useLlmConfig } from './hooks/useLlmConfig.js';

function App() {
  const [activeSection, setActiveSection] = useState('foundations');
  const llmConfig = useLlmConfig();

  const sections = {
    foundations: <FoundationsSection llmConfig={llmConfig} />,
    patterns: <PatternsSection llmConfig={llmConfig} />,
    orchestration: <OrchestrationSection llmConfig={llmConfig} />
  };

  return (
    <div className="app-shell">
      <Nav activeSection={activeSection} onSelect={setActiveSection} llmConfig={llmConfig} />

      {Object.keys(sections).map((key) => (
        <div
          key={key}
          className={`section-wrap ${activeSection === key ? 'section-active' : ''}`}
          role="tabpanel"
          aria-hidden={activeSection !== key}
        >
          {sections[key]}
        </div>
      ))}

      <Footer />
    </div>
  );
}

export default App;

import { useState } from 'react';
import Nav from './components/Nav.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import FoundationsSection from './sections/FoundationsSection.jsx';
import LabSection from './sections/LabSection.jsx';
import SimulatorSection from './sections/SimulatorSection.jsx';
import { useLlmConfig } from './hooks/useLlmConfig.js';

// Persistent 3-tab shell: every section stays mounted (CSS display:none),
// so sub-tab positions, inputs and run state survive tab switches. Each
// section is wrapped in its own error boundary so a crash degrades to an
// inline card instead of a blank screen.
function App() {
  const [activeSection, setActiveSection] = useState('foundations');
  const llmConfig = useLlmConfig();

  const sections = {
    foundations: (
      <ErrorBoundary key="foundations"><FoundationsSection /></ErrorBoundary>
    ),
    lab: (
      <ErrorBoundary key="lab"><LabSection llmConfig={llmConfig} /></ErrorBoundary>
    ),
    simulator: (
      <ErrorBoundary key="simulator"><SimulatorSection llmConfig={llmConfig} /></ErrorBoundary>
    )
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

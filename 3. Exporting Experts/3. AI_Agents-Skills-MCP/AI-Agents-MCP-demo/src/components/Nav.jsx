/**
 * Nav Component
 * Top-level section navigation for the AI Agents, Skills & MCP demo
 */

const SECTIONS = [
  { id: 'agent', icon: '🤖', label: 'Agent' },
  { id: 'skills', icon: '🧩', label: 'Skills' },
  { id: 'mcp', icon: '🔌', label: 'MCP' }
];

const Nav = ({ activeSection, onSelect }) => {
  return (
    <nav style={{
      display: 'flex',
      background: '#1e293b',
      borderBottom: '1px solid #334155',
      padding: '0 16px'
    }}>
      <div style={{
        display: 'flex',
        gap: '4px',
        maxWidth: '900px',
        margin: '0 auto',
        width: '100%'
      }}>
        {SECTIONS.map((section) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => onSelect(section.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '14px 20px',
                background: 'none',
                border: 'none',
                borderBottom: isActive ? '2px solid #10b981' : '2px solid transparent',
                color: isActive ? '#34d399' : '#94a3b8',
                fontSize: '14px',
                fontWeight: isActive ? '600' : '500',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={e => { if (!isActive) e.target.style.color = '#e2e8f0'; }}
              onMouseOut={e => { if (!isActive) e.target.style.color = '#94a3b8'; }}
            >
              <span style={{ fontSize: '16px' }}>{section.icon}</span>
              {section.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Nav;

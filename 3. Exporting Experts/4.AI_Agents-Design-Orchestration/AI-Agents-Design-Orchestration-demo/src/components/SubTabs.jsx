/**
 * SubTabs Component
 * Pill-style sub-navigation within a section.
 */

const SubTabs = ({ tabs, active, onSelect }) => (
  <div className="subtabs" role="tablist">
    {tabs.map((tab) => {
      const isActive = active === tab.id;
      return (
        <button
          key={tab.id}
          className={`subtab-btn ${isActive ? 'subtab-active' : ''}`}
          onClick={() => onSelect(tab.id)}
          role="tab"
          aria-selected={isActive}
        >
          <span>{tab.icon}</span>
          {tab.label}
        </button>
      );
    })}
  </div>
);

export default SubTabs;

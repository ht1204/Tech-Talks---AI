// Generic pill-style sub-navigation.
const SubTabs = ({ tabs, active, onSelect }) => (
  <div className="subtabs" role="tablist">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        role="tab"
        aria-selected={active === tab.id}
        className={`subtab-btn ${active === tab.id ? 'subtab-active' : ''}`}
        onClick={() => onSelect(tab.id)}
      >
        <span>{tab.icon}</span>
        <span>{tab.label}</span>
      </button>
    ))}
  </div>
);

export default SubTabs;

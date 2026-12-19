// Gradient banner at the top of each section.
const SectionHeader = ({ icon, title, subtitle, variant }) => (
  <div className={`section-header ${variant ? `header-variant-${variant}` : ''}`}>
    <div className="header-icon">{icon}</div>
    <div>
      <h1 className="header-title">{title}</h1>
      <div className="header-subtitle">{subtitle}</div>
    </div>
  </div>
);

export default SectionHeader;

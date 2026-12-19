/**
 * SectionHeader Component
 * Gradient banner for each top-level section.
 */

const SectionHeader = ({ title, subtitle }) => (
  <div className="section-header">
    <h2>{title}</h2>
    <p>{subtitle}</p>
  </div>
);

export default SectionHeader;

/**
 * LifecycleStepper Component
 * The 7-step orchestration process indicator (Plan → … → Optimize),
 * active/completed states synced with the running simulation.
 */

import { ORCHESTRATION_STEPS } from '../constants/orchestrationConstants.js';

const LifecycleStepper = ({ phaseIdx }) => (
  <div className="lifecycle">
    {ORCHESTRATION_STEPS.map((step, idx) => {
      const stateClass = idx === phaseIdx ? 'step-active' : idx < phaseIdx ? 'step-done' : '';
      return (
        <div key={step.id} className={`lifecycle-step ${stateClass}`}>
          <div className="lifecycle-dot">{idx < phaseIdx ? '✓' : step.icon}</div>
          <span className="lifecycle-label">{step.label}</span>
        </div>
      );
    })}
  </div>
);

export default LifecycleStepper;

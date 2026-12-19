import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import ValidatorConfig from '../src/components/ValidatorConfig.jsx';
import { SIM_GUARD_DEFAULTS } from '../src/constants/simulatorConstants.js';

// Reproduces the exact data path SimulatorSection's Configure tab now uses:
// config.guard = deep clone of SIM_GUARD_DEFAULTS (previously .guard → undefined → crash).
const guard = JSON.parse(JSON.stringify(SIM_GUARD_DEFAULTS));
const html = renderToString(createElement(ValidatorConfig, { guard, onChange: () => {}, compact: true }));

if (!html || html.length < 500) {
  console.error('RENDER TEST FAILED — ValidatorConfig output too small:', html.length);
  process.exit(1);
}
const chips = (html.match(/chip/g) || []).length;
const enabled = (html.match(/chip-active/g) || []).length;
console.log(`RENDER OK — ${html.length} chars, ${chips} chips, ${enabled} enabled validators`);
if (enabled < 8) {
  console.error('Expected 8 enabled validators, got', enabled);
  process.exit(1);
}

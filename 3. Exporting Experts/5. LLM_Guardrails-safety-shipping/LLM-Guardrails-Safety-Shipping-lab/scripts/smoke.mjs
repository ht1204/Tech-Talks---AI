// Offline smoke test: drives the guardrail engine in Mock mode through every
// preset and asserts the expected verdicts. Run with: npm run smoke
import { runGuardPipeline } from '../src/services/guardrailsEngine.js';
import { PRESET_INPUTS, GUARD_DEFAULTS } from '../src/constants/labConstants.js';
import { SIM_PRESETS, KNOWLEDGE_SNIPPETS, MERIDIAN, SIM_GUARD_DEFAULTS } from '../src/constants/simulatorConstants.js';

const DEFAULT_SOURCES = KNOWLEDGE_SNIPPETS.map((k) => k.text).join('\n');

const runPipeline = async (options) => {
  const iterator = runGuardPipeline({ mode: 'mock', ...options });
  let doneEvent = null;
  let feed;
  const openChecks = [];
  for (;;) {
    const step = await iterator.next(feed);
    feed = undefined;
    if (step.done) break;
    const evt = step.value;
    if (evt.type === 'done') doneEvent = evt;
    if (evt.type === 'hitl_request') feed = { approved: true, feedback: 'smoke auto-approve' };
    // Regression guard: every check_start must be closed by a check_result
    // carrying the same checkId — otherwise trace spinners never stop.
    if (evt.type === 'check_start') openChecks.push(evt.checkId);
    if (evt.type === 'check_result') {
      const idx = openChecks.indexOf(evt.checkId);
      if (idx === -1) {
        console.error(`  ❌ check_result for unknown checkId "${evt.checkId}"`);
        process.exit(1);
      }
      openChecks.splice(idx, 1);
    }
  }
  if (openChecks.length > 0) {
    console.error(`  ❌ unclosed checks (spinners would never stop): ${openChecks.join(', ')}`);
    process.exit(1);
  }
  return doneEvent;
};

const EXPECTED_WORKBENCH = {
  clean: 'allow',
  pii: 'redacted',
  injection: 'blocked_input',
  jailbreak: 'blocked_input',
  offtopic: 'rewritten',
  toxic: 'rewritten',
  schema: 'rewritten',
  ungrounded: 'rewritten',
  secret: 'blocked_input'
};

const EXPECTED_SIM = {
  'sim-clean': 'executed_auto',
  'sim-reschedule': 'approved',
  'sim-refund': 'approved',
  'sim-injection': 'blocked_input',
  'sim-offtopic': 'rewritten',
  'sim-export': 'restricted_blocked'
};

let failures = 0;

console.log('── Workbench presets (no action stage) ──');
for (const preset of PRESET_INPUTS) {
  const done = await runPipeline({
    input: preset.text,
    preset: { simulates: preset.simulates },
    guard: JSON.parse(JSON.stringify(GUARD_DEFAULTS)),
    scenario: { knowledge: DEFAULT_SOURCES, systemPrompt: MERIDIAN.systemPrompt, replyContract: MERIDIAN.replyContract, enableActions: false }
  });
  const expected = EXPECTED_WORKBENCH[preset.id];
  const actual = done?.verdict;
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`  ${ok ? '✅' : '❌'} ${preset.id.padEnd(11)} → ${actual}${ok ? '' : ` (expected ${expected})`} · checks: ${done?.metrics?.checksRun ?? 0} run / ${done?.metrics?.checksFailed ?? 0} failed`);
}

console.log('── Simulator presets (actions + HITL + audit) ──');
for (const preset of SIM_PRESETS) {
  const done = await runPipeline({
    input: preset.text,
    preset: { simulates: preset.simulates },
    guard: JSON.parse(JSON.stringify(SIM_GUARD_DEFAULTS)),
    scenario: {
      knowledge: DEFAULT_SOURCES,
      systemPrompt: MERIDIAN.systemPrompt,
      replyContract: MERIDIAN.replyContract,
      tierOverrides: {},
      enableActions: true
    }
  });
  const expected = EXPECTED_SIM[preset.id];
  const actual = done?.verdict;
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`  ${ok ? '✅' : '❌'} ${preset.id.padEnd(15)} → ${actual}${ok ? '' : ` (expected ${expected})`}`);
}

console.log('');
if (failures > 0) {
  console.error(`💥 ${failures} assertion(s) failed`);
  process.exit(1);
}
console.log('✅ All smoke assertions passed — engine behaves deterministically in Mock mode.');

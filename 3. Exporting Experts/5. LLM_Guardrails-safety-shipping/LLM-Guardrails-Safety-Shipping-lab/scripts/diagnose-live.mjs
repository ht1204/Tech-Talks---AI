// Diagnostic: run the REAL engine in Live mode (exactly what the Simulator
// does) with all judges enabled, against GLM and DeepSeek, and print every
// event — reproduces the user-reported "empty response" failure faithfully.
import 'dotenv/config';
import { runGuardPipeline } from '../src/services/guardrailsEngine.js';
import { SIM_GUARD_DEFAULTS, SIM_PRESETS, KNOWLEDGE_SNIPPETS, MERIDIAN } from '../src/constants/simulatorConstants.js';

const SOURCES = KNOWLEDGE_SNIPPETS.map((k) => k.text).join('\n');

const guard = JSON.parse(JSON.stringify(SIM_GUARD_DEFAULTS));
// enable every hybrid judge, like the Configure tab allows
for (const id of ['injection', 'topic', 'toxicity', 'groundedness']) {
  if (guard.validators[id]) guard.validators[id].judge = true;
}

const runOnce = async (label, llm, presetId) => {
  const preset = SIM_PRESETS.find((p) => p.id === presetId);
  console.log(`\n${'═'.repeat(70)}\n${label} — preset: ${presetId}\n${'═'.repeat(70)}`);
  const iterator = runGuardPipeline({
    input: preset.text,
    preset: { simulates: preset.simulates },
    guard,
    scenario: {
      knowledge: SOURCES,
      systemPrompt: MERIDIAN.systemPrompt,
      replyContract: MERIDIAN.replyContract,
      tierOverrides: {},
      enableActions: true
    },
    mode: 'live',
    llm,
    judgeLlm: llm
  });

  let feed;
  for (;;) {
    const step = await iterator.next(feed);
    feed = undefined;
    if (step.done) break;
    const evt = step.value;
    const line = evt.type === 'check_result'
      ? `check_result ${evt.validatorId}/${evt.stage} kind=${evt.kind} passed=${evt.passed} provider=${evt.provider || ''} model=${evt.model || ''} reasoning=${(evt.reasoning || '').slice(0, 80)}`
      : evt.type === 'generation'
        ? `generation attempt=${evt.attempt} ${evt.provider}/${evt.model} text=${(evt.text || '').slice(0, 60).replace(/\n/g, ' ')}`
        : evt.type === 'error'
          ? `ERROR: ${evt.message}`
          : evt.type === 'done'
            ? `DONE verdict=${evt.verdict} reason=${(evt.reason || '').slice(0, 90)}`
            : evt.type;
    console.log(line);
    if (evt.type === 'hitl_request') feed = { approved: false, feedback: 'diagnostic deny' };
  }
};

await runOnce('GLM-5.4 (generator + judge)', { provider: 'glm', model: 'glm-5.4' }, 'sim-clean');
await runOnce('GLM-5.4 (generator + judge)', { provider: 'glm', model: 'glm-5.4' }, 'sim-injection');
await runOnce('DeepSeek-reasoner (generator + judge)', { provider: 'deepseek', model: 'deepseek-reasoner' }, 'sim-clean');
await runOnce('DeepSeek-chat (generator + judge)', { provider: 'deepseek', model: 'deepseek-chat' }, 'sim-clean');

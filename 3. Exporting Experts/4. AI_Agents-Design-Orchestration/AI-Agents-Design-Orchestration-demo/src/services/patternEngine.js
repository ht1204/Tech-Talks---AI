/**
 * Pattern Engine
 * Executes the 8 agentic design patterns step by step as async generators,
 * in Mock mode (deterministic, offline) or Live mode (real LLM calls through
 * the proxy server). Every yielded event feeds the UI: step cards, diagram
 * node states, tool calls, gates, routes and final metrics.
 */

import { completeLLM } from './llmService.js';
import { runTool, REACT_TOOL_CATALOG } from './toolService.js';
import { estimateTokens } from '../utils/metrics.js';
import { truncate } from '../utils/formatters.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MOCK_DELAY = 550;

const checkAborted = (signal) => {
  if (signal?.aborted) {
    const error = new Error('Run cancelled');
    error.name = 'AbortError';
    throw error;
  }
};

export const extractJson = (text) => {
  if (text == null) return null;
  const raw = String(text).replace(/```(?:json)?\n?/g, '').trim();
  const start = raw.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < raw.length; i++) {
    if (raw[i] === '{') depth++;
    if (raw[i] === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(raw.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
};

const mockResult = (text, input) => ({
  provider: 'simulation',
  model: 'mock',
  text,
  reasoning: null,
  usage: { inputTokens: estimateTokens(input) + 60, outputTokens: estimateTokens(text) },
  latencyMs: 320 + Math.round(Math.random() * 280)
});

const runStep = async (spec, ctx, stepCtx = {}) => {
  checkAborted(ctx.signal);
  const prompt = spec.prompt ? spec.prompt(ctx.input, stepCtx) : ctx.input;
  const system = typeof spec.system === 'function' ? spec.system(ctx, stepCtx) : (spec.system || undefined);

  if (ctx.mode === 'live') {
    return completeLLM({ provider: ctx.llm.provider, model: ctx.llm.model, system, prompt, maxTokens: ctx.maxTokens || 1400 });
  }

  await sleep(MOCK_DELAY * (0.7 + Math.random() * 0.7));
  const text = spec.mock(ctx.input, stepCtx);
  return mockResult(text, ctx.input);
};

async function* emitStep(spec, ctx, stepCtx = {}) {
  const stepStart = { key: spec.key, nodeId: spec.nodeId, title: spec.title, agent: spec.agent, parallel: !!spec.parallel };
  yield { type: 'step_start', step: stepStart };

  const result = await runStep(spec, ctx, stepCtx);
  checkAborted(ctx.signal);

  const prompt = spec.prompt ? spec.prompt(ctx.input, stepCtx) : ctx.input;
  const system = typeof spec.system === 'function' ? spec.system(ctx, stepCtx) : (spec.system || undefined);

  yield {
    type: 'step_complete',
    step: {
      ...stepStart,
      output: result.text,
      reasoning: result.reasoning,
      usage: result.usage,
      latencyMs: result.latencyMs,
      model: result.model,
      provider: result.provider,
      prompt,
      system
    }
  };
  return result;
}

async function* emitParallelGroup(specs, ctx, stepCtx = {}) {
  for (const spec of specs) {
    yield { type: 'step_start', step: { key: spec.key, nodeId: spec.nodeId, title: spec.title, agent: spec.agent, parallel: true } };
  }
  const results = await Promise.all(specs.map((spec) => runStep(spec, ctx, stepCtx)));
  checkAborted(ctx.signal);
  const completed = [];
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const prompt = spec.prompt ? spec.prompt(ctx.input, stepCtx) : ctx.input;
    const system = typeof spec.system === 'function' ? spec.system(ctx, stepCtx) : (spec.system || undefined);
    const result = results[i];
    yield {
      type: 'step_complete',
      step: {
        key: spec.key,
        nodeId: spec.nodeId,
        title: spec.title,
        agent: spec.agent,
        parallel: true,
        output: result.text,
        reasoning: result.reasoning,
        usage: result.usage,
        latencyMs: result.latencyMs,
        model: result.model,
        provider: result.provider,
        prompt,
        system
      }
    };
    completed.push(result);
  }
  return completed;
}

/* ============ System prompts (Live mode) ============ */

const SINGLE_SYSTEM = 'You are a single AI agent (one model, one toolset, one loop). Restate the goal in one line, list a 3-step plan, execute the plan mentally step by step, then verify and deliver the final answer. Be concise, structured, and use markdown.';

const MULTI_PLANNER_SYSTEM = 'You are the planning agent of a multi-agent system. Split the task into exactly 3 numbered subtasks, one line each, addressed to: (1) Coder Agent, (2) Analyst Agent, (3) Ops Agent. Output only the numbered list, no extra prose.';

const multiAgentSystem = (role) => `You are the ${role} in a multi-agent team. Complete your assigned subtask in 3-5 concise bullet points. Stay strictly within your specialty. Coordinate by referencing what other agents should know from your result.`;

const CONSENSUS_SYSTEM = 'You are the consensus agent. Merge the three contributions below into one final answer. Resolve conflicts explicitly (state which contribution won and why). Output: **Consensus answer** followed by the merged result, then **Conflicts resolved** with one line each.';

const CHAIN_EXTRACT_SYSTEM = 'You are step 1 of a prompt chain: Extract. Turn the raw input into a numbered list of concrete, verifiable requirements. Output only the numbered list.';
const CHAIN_DESIGN_SYSTEM = 'You are step 2 of a prompt chain: Design. Based on the extracted requirements, propose a concrete design: components, data flow, and key trade-offs. Keep it under 200 words.';
const CHAIN_GENERATE_SYSTEM = 'You are step 3 of a prompt chain: Generate. Implement the design. If it is a coding task, produce one fenced code block plus 2 validation steps. Otherwise produce the final polished deliverable.';

const ROUTER_SYSTEM = 'You are a router. Classify the user request into exactly one route: "code" (implementation, refactoring, debugging, APIs), "analysis" (comparison, evaluation, explanation), or "ops" (deployment, incidents, infrastructure, costs). Respond ONLY with minified JSON: {"route":"code|analysis|ops","confidence":0.93,"reason":"one short sentence"}';

const routeHandlerSystem = (route) => ({
  code: 'You are the Code Handler agent. Provide a focused implementation or fix with a fenced code block and a short explanation of key decisions.',
  analysis: 'You are the Analysis Handler agent. Provide a structured comparison or evaluation with a clear recommendation at the end.',
  ops: 'You are the Ops Handler agent. Provide concrete operational steps: what to check, what to run, and how to verify the fix. Use numbered steps.'
}[route]);

const evaluatorSystem = (focus) => `You are evaluator ${focus}. Review the work from your single angle only. Output 3-4 bullet points: verdict first (GOOD / WARN / BLOCK), then findings with severity.`;

const AGGREGATOR_SYSTEM = 'You are the aggregator of a parallelization fan-out. Merge the evaluator verdicts below into one decision: PROCEED / PROCEED-WITH-FIXES / BLOCK, then the combined findings (deduplicated, most severe first), then one improvement action.';

const ORCH_SYSTEM = 'You are the orchestrator. Decompose the goal into 3 tasks maximum. Respond ONLY with minified JSON: {"tasks":[{"title":"short task","worker":"research|write|review"}]}';

const workerSystem = (worker) => ({
  research: 'You are the research worker. Investigate your assigned task and return key facts and options as concise bullets.',
  write: 'You are the writing worker. Produce the requested deliverable section, concise and structured.',
  review: 'You are the review worker. Critically check your assigned task output area and list risks with severity.'
}[worker] || 'You are a specialized worker agent. Complete the assigned task concisely.');

const SYNTHESIS_SYSTEM = 'You are the orchestrator synthesizing worker results. Produce the final deliverable that fully answers the original goal, referencing each worker\u2019s contribution (Research / Writing / Review). Close with **Coverage check**: one line confirming nothing is missing.';

const REFLECT_GENERATE_SYSTEM = 'You are the generator in a reflection loop. Produce a solid first draft of the requested deliverable. Structured markdown, under 250 words.';
const REFLECT_CRITIC_SYSTEM = 'You are the critic in a reflection loop. Score the draft 1-10 against: correctness, completeness, actionability. Respond ONLY with minified JSON: {"score":7,"issues":["issue 1","issue 2","issue 3"]}. List 2-4 concrete, fixable issues.';
const REFLECT_REFINE_SYSTEM = 'You are the refiner in a reflection loop. Rewrite the draft fixing every listed issue. Keep the structure, raise the quality. Output the improved version only.';

const REACT_SYSTEM = (tools) => `You are a ReAct agent. Interleave Thought, Action and Observation.

Available tools:
${tools.map((t) => `- ${t.name}(${t.args}): ${t.description}`).join('\n')}

Rules:
- Respond ONLY with minified JSON: {"thought":"...","action":"tool_name or finish","args":{...},"final":"final answer when action is finish"}
- Use tools for anything computable or lookupable. Never guess numbers.
- Call "finish" once you are confident. Maximum 5 tool calls.`;

/* ============ Mock content generators ============ */

const mockSingle = (input) => [
  '**🎯 Goal restated:**',
  truncate(input, 120),
  '',
  '**🏗️ Plan (3 steps):**',
  '1. Parse the request and identify the deliverable',
  '2. Draft the solution with the right structure',
  '3. Self-verify against the original request',
  '',
  '**⚙️ Execution:**',
  '- Parsed request: task is well-defined, single-domain, no external lookups required.',
  '- Drafted solution covering the requested structure and edge cases.',
  '- Verified: every requirement in the request is addressed by a section of the answer.',
  '',
  '**✅ Final answer:**',
  'A focused, single-agent response. One context window held the whole task, one prompt to tune, zero coordination overhead - the sweet spot for well-defined work.'
].join('\n');

const mockPlanner = (input) => [
  '**📋 Decomposition for the team:**',
  `1. **Coder Agent** - implement the technical core of: ${truncate(input, 70)}`,
  `2. **Analyst Agent** - evaluate impact, trade-offs and success metrics for: ${truncate(input, 70)}`,
  `3. **Ops Agent** - handle deployment, monitoring and rollback for: ${truncate(input, 70)}`,
  '',
  'Each subtask is independent enough to run in parallel; the consensus agent merges results at the end.'
].join('\n');

const mockMultiAgent = (role) => (input) => [
  `**${role} contribution:**`,
  `- Requirement understood: ${truncate(input, 80)}`,
  '- Approach: keep the scope tight, use standard tooling, define the interface first.',
  '- Deliverable: my section is complete and hands off cleanly to the consensus step.',
  `- Risk I own: ${role === 'Coder' ? 'implementation complexity' : role === 'Analyst' ? 'assumption drift' : 'environment differences'}.`
].join('\n');

const mockConsensus = () => [
  '**🤝 Consensus answer:**',
  '- **Coder:** implementation plan is sound and self-contained. *(kept)*',
  '- **Analyst:** metrics and trade-offs quantified. *(kept)*',
  '- **Ops:** rollout guarded by health checks and rollback. *(kept)*',
  '',
  '**⚔️ Conflicts resolved:**',
  '- Coder wanted to ship now; Ops required a canary first -> resolved: canary for 10% of traffic, 15 minutes.'
].join('\n');

const mockExtract = (input) => [
  '**🧾 Extracted requirements:**',
  `1. Understand the subject of: "${truncate(input, 90)}"`,
  '2. Identify the core deliverable expected',
  '3. Note constraints and implicit quality bar',
  '4. Define what "done" looks like before designing'
].join('\n');

const mockDesign = (input) => [
  '**🏗️ Proposed design:**',
  '- **Component A (interface layer):** parses input, validates, and normalizes for downstream steps.',
  `- **Component B (core engine):** carries out the main transformation requested by "${truncate(input, 60)}".`,
  '- **Component C (verification):** checks output against the requirements from step 1.',
  '',
  '**Data flow:** A -> B -> C with a feedback edge from C to B on validation failure.',
  '',
  '**Key trade-off:** simplicity over configurability - three components instead of a plugin system.'
].join('\n');

const mockGenerate = () => [
  '**💻 Implementation:**',
  '```js',
  'function solve(input) {',
  '  const normalized = parse(input);   // Component A',
  '  const result = transform(normalized); // Component B',
  '  return verify(result) ? result : retry(); // Component C',
  '}',
  '```',
  '',
  '**🧪 Validation:**',
  '1. Run with a minimal example and assert the shape of the output.',
  '2. Run with an edge case (empty input) and assert graceful failure.'
].join('\n');

const mockRouteClassify = (input) => {
  const lower = input.toLowerCase();
  if (/code|function|refactor|bug|error|api|typescript|500|compile/.test(lower)) {
    return { route: 'code', confidence: 0.93, reason: 'Mentions implementation, refactoring or a runtime error.' };
  }
  if (/deploy|server|down|latency|incident|prod|pipeline|infrastructure|cost/.test(lower)) {
    return { route: 'ops', confidence: 0.89, reason: 'Mentions infrastructure, incidents or operations.' };
  }
  return { route: 'analysis', confidence: 0.81, reason: 'Asks for explanation, comparison or evaluation.' };
};

const mockRouteHandler = (route) => (input) => ({
  code: [
    '**👩‍💻 Code Handler output:**',
    '```js',
    '// Focused fix for the reported issue',
    'export async function handle(request) {',
    '  const validated = schema.parse(request.body);',
    '  const result = await service.process(validated);',
    '  return { ok: true, result };',
    '}',
    '```',
    '',
    `**Key decisions:** input validated at the boundary; failure surfaces as a typed error. Task: ${truncate(input, 60)}`
  ].join('\n'),
  analysis: [
    '**📊 Analysis Handler output:**',
    `- **Option A:** fastest to ship, higher maintenance. Fit: short-lived features.`,
    `- **Option B:** more structure, slower start. Fit: long-lived core systems.`,
    '',
    `**Recommendation:** Option B - the request (${truncate(input, 55)}) implies a durable component.`,
    '**Why:** the cost of structure is paid once; the cost of maintenance is paid forever.'
  ].join('\n'),
  ops: [
    '**🛠️ Ops Handler output:**',
    '1. Check current status: `kubectl get pods -n checkout`',
    '2. Roll back if error rate > 1%: `deploy rollback checkout --release 2.4`',
    '3. Verify recovery: watch p99 latency for 10 minutes',
    '4. Page the on-call if latency is still > 1.5s after rollback',
    '',
    `**Priority:** restore service first, root-cause second. Trigger: ${truncate(input, 60)}`
  ].join('\n')
}[route]);

const mockEvaluator = (focus) => () => [
  `**${focus.toUpperCase()} verdict: GOOD**`,
  `- [minor] One path lacks an explicit error handler.`,
  `- [info] ${focus} profile is within expected bounds for this class of work.`,
  `- [ok] No blocking ${focus.toLowerCase()} issues found.`
].join('\n');

const mockAggregator = () => [
  '**🧮 Aggregated decision: PROCEED-WITH-FIXES**',
  '',
  '**Combined findings (severity order):**',
  '1. [minor] Missing error handler on one path (from correctness).',
  '2. [info] Performance within bounds (from performance).',
  '3. [ok] No blocking security findings (from security).',
  '',
  '**Improvement action:** add the missing error handler, then ship.'
].join('\n');

const mockOrchPlan = (input) => [
  '**🎼 Decomposition plan:**',
  `1. [research] Gather what is needed for: ${truncate(input, 70)}`,
  `2. [write] Produce the main deliverable for: ${truncate(input, 70)}`,
  '3. [review] Check the deliverable for gaps and risks',
  '',
  'Tasks 1-3: research and writing can overlap; review runs last and feeds synthesis.'
].join('\n');

const mockWorker = (worker) => (input) => [
  `**${worker} worker result:**`,
  `- Investigated: ${truncate(input, 70)}`,
  '- Key finding: the core structure holds; two details need pinning down.',
  '- Output: my section is ready for synthesis with the other workers.'
].join('\n');

const mockSynthesis = () => [
  '**📌 Final deliverable (synthesized):**',
  '- **Research:** collected the required facts and constraints. *(contributed)*',
  '- **Writing:** produced the main deliverable section. *(contributed)*',
  '- **Review:** flagged two risks, both mitigated in the final version. *(contributed)*',
  '',
  '**Coverage check:** every planned task returned a result - nothing missing.'
].join('\n');

const mockReflectDraft = (input) => [
  '**📄 Draft v1:**',
  `**Plan for "${truncate(input, 70)}"**`,
  '',
  '1. Assess the current state.',
  '2. Define the target state.',
  '3. Execute the migration.',
  '',
  'This plan covers the happy path end to end.'
].join('\n');

const mockCritic = () => JSON.stringify({
  score: 6.5,
  issues: [
    'No rollback plan if execution fails halfway',
    'No success criteria - "done" is undefined',
    'No owner per phase - accountability unclear'
  ]
});

const mockRefined = (input) => [
  '**📄 Draft v2 (after reflection):**',
  `**Plan for "${truncate(input, 70)}"**`,
  '',
  '1. **Assess** (owner: architect) - baseline metrics captured in a written report.',
  '2. **Define target** (owner: architect) - success criteria: p99 < 400ms, zero data loss, sign-off recorded.',
  '3. **Execute** (owner: engineer) - phased rollout with checkpoints after each phase.',
  '4. **Rollback** (owner: engineer) - any checkpoint fails -> restore snapshot, revert traffic, 15-minute RTO.',
  '',
  '*Issues fixed: rollback plan ✓ · success criteria ✓ · owners ✓*'
].join('\n');

const MOCK_REACT_TRAJECTORY = [
  { thought: 'The question asks for a monthly cost. I need: calls/day, tokens per call, price per 1M tokens. Let me compute total input tokens first.', action: 'calculator', args: { expression: '150000 * 800' } },
  { thought: '120M input tokens/day. Now output tokens: 150k calls x 200 output tokens.', action: 'calculator', args: { expression: '150000 * 200' } },
  { thought: 'Input 120M + output 30M tokens per day. Cost at $2.50/1M input and $10/1M output - let me get an exact estimate.', action: 'cost_estimator', args: { provider: 'openai', inputTokens: 120000000, outputTokens: 30000000 } },
  { thought: '$600/day for one agent. Three agents -> x3, and a month -> x30.', action: 'calculator', args: { expression: '600 * 3 * 30' } }
];

/* ============ Pattern runners ============ */

async function* runSingle(ctx) {
  yield { type: 'info', text: 'Single agent: one reasoning loop - plan, act, observe, answer.' };
  const result = yield* emitStep({
    key: 'reason', nodeId: 'agent', title: 'Agent reasoning', agent: 'Agent',
    system: SINGLE_SYSTEM, prompt: (input) => input, mock: mockSingle
  }, ctx);
  return result.text;
}

async function* runMulti(ctx) {
  yield { type: 'info', text: 'Multi-agent: a planner splits the task, three specialists run in parallel, consensus merges.' };
  const plan = yield* emitStep({
    key: 'plan', nodeId: 'planner', title: 'Planner decomposes', agent: 'Planner',
    system: MULTI_PLANNER_SYSTEM,
    prompt: (input) => `Split this task for the team:\n${input}`,
    mock: mockPlanner
  }, ctx);

  const roles = [
    { key: 'coder', nodeId: 'a1', title: 'Coder Agent', agent: 'Coder', system: multiAgentSystem('Coder Agent'), mock: mockMultiAgent('Coder') },
    { key: 'analyst', nodeId: 'a2', title: 'Analyst Agent', agent: 'Analyst', system: multiAgentSystem('Analyst Agent'), mock: mockMultiAgent('Analyst') },
    { key: 'ops', nodeId: 'a3', title: 'Ops Agent', agent: 'Ops', system: multiAgentSystem('Ops Agent'), mock: mockMultiAgent('Ops') }
  ].map((spec) => ({ ...spec, prompt: (input) => `Task: ${input}\n\nPlanner output:\n${plan.text}` }));

  yield { type: 'info', text: 'Fan-out: three specialized agents working simultaneously…' };
  const results = yield* emitParallelGroup(roles, ctx);

  const final = yield* emitStep({
    key: 'consensus', nodeId: 'consensus', title: 'Consensus merge', agent: 'Consensus',
    system: CONSENSUS_SYSTEM,
    prompt: (input) => `Original task: ${input}\n\nCoder:\n${results[0].text}\n\nAnalyst:\n${results[1].text}\n\nOps:\n${results[2].text}`,
    mock: mockConsensus
  }, ctx);
  return final.text;
}

const CHAIN_GATES = [
  { nodeId: 'gate1', label: 'Requirements are structured', check: (text) => (/(?:^|\n)\s*(?:\d+\.|[-*])/.test(text) && text.length > 60) },
  { nodeId: 'gate2', label: 'Design names concrete components', check: (text) => /component|module|service|layer|interface|api|flow/i.test(text) },
  { nodeId: 'gate3', label: 'Output is a usable deliverable', check: (text) => (text.includes('```') || text.length > 200) }
];

async function* runChaining(ctx) {
  yield { type: 'info', text: 'Prompt chaining: Extract -> Design -> Generate, with a programmatic gate after each step.' };

  const specs = [
    { key: 'extract', nodeId: 's1', title: 'Step 1: Extract requirements', agent: 'LLM 1', system: CHAIN_EXTRACT_SYSTEM, mock: mockExtract },
    { key: 'design', nodeId: 's2', title: 'Step 2: Design', agent: 'LLM 2', system: CHAIN_DESIGN_SYSTEM, mock: mockDesign },
    { key: 'generate', nodeId: 's3', title: 'Step 3: Generate', agent: 'LLM 3', system: CHAIN_GENERATE_SYSTEM, mock: mockGenerate }
  ];

  let state = ctx.input;
  let stateLabel = 'the raw task';

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const result = yield* emitStep({ ...spec, prompt: () => `Input (${stateLabel}):\n${state}` }, ctx, { previous: state });
    state = result.text;
    stateLabel = spec.title;

    const gate = CHAIN_GATES[i];
    const passed = gate.check(state);
    yield { type: 'gate', gate: { nodeId: gate.nodeId, label: gate.label, passed, detail: passed ? 'Gate passed - continuing to the next step.' : 'Gate failed - feeding the issue back for one retry.' } };
    checkAborted(ctx.signal);

    if (!passed) {
      yield { type: 'info', text: `🔄 Gate "${gate.label}" failed → retrying ${spec.title} once with feedback.` };
      const retry = yield* emitStep({
        ...spec,
        key: `${spec.key}-retry`,
        title: `${spec.title} (retry)`,
        prompt: () => `Your previous output failed the check "${gate.label}". Fix it and output the corrected version.\n\nPrevious output:\n${state}`
      }, ctx, { previous: state });
      state = retry.text;
      const passedRetry = gate.check(state);
      yield { type: 'gate', gate: { nodeId: gate.nodeId, label: gate.label, passed: passedRetry, detail: passedRetry ? 'Retry passed the gate.' : 'Retry still failed - continuing with best effort (a real system would halt here).' } };
    }
  }
  return state;
}

async function* runRouting(ctx) {
  yield { type: 'info', text: 'Routing: classify the intent first, then dispatch to the matching handler.' };

  yield { type: 'step_start', step: { key: 'classify', nodeId: 'router', title: 'Router classifies intent', agent: 'Router' } };

  let routeInfo;
  const classifierPrompt = `Classify this request:\n${ctx.input}`;

  if (ctx.mode === 'live') {
    const result = await completeLLM({ provider: ctx.llm.provider, model: ctx.llm.model, system: ROUTER_SYSTEM, prompt: classifierPrompt, maxTokens: 300, disableThinking: true });
    routeInfo = extractJson(result.text) || mockRouteClassify(ctx.input);
    yield {
      type: 'step_complete',
      step: { key: 'classify', nodeId: 'router', title: 'Router classifies intent', agent: 'Router', output: `Route: **${routeInfo.route}** (confidence ${(routeInfo.confidence ?? 0.8).toFixed(2)})\n\n${routeInfo.reason || ''}`, usage: result.usage, latencyMs: result.latencyMs, model: result.model, provider: result.provider, prompt: classifierPrompt, system: ROUTER_SYSTEM }
    };
  } else {
    await sleep(MOCK_DELAY * 0.6);
    routeInfo = mockRouteClassify(ctx.input);
    yield {
      type: 'step_complete',
      step: { key: 'classify', nodeId: 'router', title: 'Router classifies intent', agent: 'Router', output: `Route: **${routeInfo.route}** (confidence ${routeInfo.confidence})\n\n${routeInfo.reason}`, usage: { inputTokens: estimateTokens(ctx.input), outputTokens: 30 }, latencyMs: 380, model: 'mock', provider: 'simulation', prompt: classifierPrompt, system: ROUTER_SYSTEM }
    };
  }

  const route = ['code', 'analysis', 'ops'].includes(routeInfo.route) ? routeInfo.route : 'analysis';
  yield { type: 'route', route: { label: route, nodeId: route === 'code' ? 'h1' : route === 'analysis' ? 'h2' : 'h3', confidence: routeInfo.confidence, reason: routeInfo.reason } };
  checkAborted(ctx.signal);

  const result = yield* emitStep({
    key: `handler-${route}`,
    nodeId: route === 'code' ? 'h1' : route === 'analysis' ? 'h2' : 'h3',
    title: `${route[0].toUpperCase() + route.slice(1)} Handler answers`,
    agent: `${route} Handler`,
    system: routeHandlerSystem(route),
    prompt: (input) => `Request (route: ${route}):\n${input}`,
    mock: mockRouteHandler(route)
  }, ctx);
  return result.text;
}

async function* runParallelization(ctx) {
  yield { type: 'info', text: 'Parallelization: three independent evaluators run at once, then an aggregator merges their verdicts.' };

  const evaluators = [
    { key: 'correctness', nodeId: 'w1', title: 'Evaluator A: correctness', agent: 'Evaluator A', system: evaluatorSystem('correctness'), mock: mockEvaluator('correctness') },
    { key: 'security', nodeId: 'w2', title: 'Evaluator B: security', agent: 'Evaluator B', system: evaluatorSystem('security'), mock: mockEvaluator('security') },
    { key: 'performance', nodeId: 'w3', title: 'Evaluator C: performance', agent: 'Evaluator C', system: evaluatorSystem('performance'), mock: mockEvaluator('performance') }
  ].map((spec) => ({ ...spec, prompt: (input) => `Review this work from your single angle:\n${input}` }));

  yield { type: 'info', text: '⚡ Fan-out: all three evaluators launched simultaneously…' };
  const results = yield* emitParallelGroup(evaluators, ctx);

  const final = yield* emitStep({
    key: 'aggregate', nodeId: 'aggregator', title: 'Aggregator merges verdicts', agent: 'Aggregator',
    system: AGGREGATOR_SYSTEM,
    prompt: (input) => `Work under review: ${input}\n\nCorrectness:\n${results[0].text}\n\nSecurity:\n${results[1].text}\n\nPerformance:\n${results[2].text}`,
    mock: mockAggregator
  }, ctx);
  return final.text;
}

async function* runOrchestrator(ctx) {
  yield { type: 'info', text: 'Orchestrator-worker: the brain decomposes the goal dynamically, workers execute in parallel, the brain synthesizes.' };

  yield { type: 'step_start', step: { key: 'decompose', nodeId: 'orch', title: 'Orchestrator decomposes goal', agent: 'Orchestrator' } };

  let tasks;
  let decomposeResult;
  const decomposePrompt = `Goal:\n${ctx.input}`;

  if (ctx.mode === 'live') {
    decomposeResult = await completeLLM({ provider: ctx.llm.provider, model: ctx.llm.model, system: ORCH_SYSTEM, prompt: decomposePrompt, maxTokens: 500, disableThinking: true });
    const parsed = extractJson(decomposeResult.text);
    tasks = Array.isArray(parsed?.tasks) && parsed.tasks.length > 0
      ? parsed.tasks.slice(0, 3).map((t, i) => ({ title: String(t.title || t.task || `Task ${i + 1}`), worker: ['research', 'write', 'review'][i] || String(t.worker || 'write') }))
      : null;
    if (!tasks) tasks = defaultTasks(ctx.input);
  } else {
    await sleep(MOCK_DELAY * 0.8);
    decomposeResult = mockResult(mockOrchPlan(ctx.input), ctx.input);
    tasks = defaultTasks(ctx.input);
  }

  yield {
    type: 'step_complete',
    step: { key: 'decompose', nodeId: 'orch', title: 'Orchestrator decomposes goal', agent: 'Orchestrator', output: decomposeResult.text, reasoning: decomposeResult.reasoning, usage: decomposeResult.usage, latencyMs: decomposeResult.latencyMs, model: decomposeResult.model, provider: decomposeResult.provider, prompt: decomposePrompt, system: typeof ORCH_SYSTEM === 'string' ? ORCH_SYSTEM : undefined }
  };
  checkAborted(ctx.signal);

  const nodeIds = ['w1', 'w2', 'w3'];
  const specs = tasks.map((task, i) => ({
    key: `worker-${i}`,
    nodeId: nodeIds[Math.min(i, 2)],
    title: `Worker: ${task.title}`,
    agent: `${task.worker} worker`,
    system: workerSystem(task.worker),
    prompt: (input) => `Goal: ${input}\n\nYour assigned task: ${task.title}`,
    mock: mockWorker(task.worker)
  }));

  yield { type: 'info', text: `📋 ${tasks.length} tasks assigned. Independent workers launched in parallel…` };
  const results = yield* emitParallelGroup(specs, ctx);

  const final = yield* emitStep({
    key: 'synthesis', nodeId: 'synthesis', title: 'Orchestrator synthesizes', agent: 'Orchestrator',
    system: SYNTHESIS_SYSTEM,
    prompt: (input) => `Original goal: ${input}\n\n${results.map((r, i) => `Task ${i + 1} (${tasks[i].worker}):\n${r.text}`).join('\n\n')}`,
    mock: mockSynthesis
  }, ctx);
  return final.text;
}

const defaultTasks = (input) => [
  { title: `research: gather what is needed for "${truncate(input, 50)}"`, worker: 'research' },
  { title: `write: produce the main deliverable for "${truncate(input, 50)}"`, worker: 'write' },
  { title: 'review: check the deliverable for gaps and risks', worker: 'review' }
];

async function* runReflection(ctx) {
  yield { type: 'info', text: 'Reflection: generate a draft, critique it against a rubric, refine it into v2.' };

  const draft = yield* emitStep({
    key: 'generate', nodeId: 'gen', title: 'Generator produces draft v1', agent: 'Generator',
    system: REFLECT_GENERATE_SYSTEM, prompt: (input) => input, mock: mockReflectDraft
  }, ctx);

  yield { type: 'step_start', step: { key: 'critique', nodeId: 'critic', title: 'Critic scores the draft', agent: 'Critic' } };

  let feedback;
  let criticResult;
  const criticPrompt = `Draft to review:\n${draft.text}`;

  if (ctx.mode === 'live') {
    criticResult = await completeLLM({ provider: ctx.llm.provider, model: ctx.llm.model, system: REFLECT_CRITIC_SYSTEM, prompt: criticPrompt, maxTokens: 400, disableThinking: true });
    feedback = extractJson(criticResult.text) || { score: 7, issues: ['Could not parse critic output - using default feedback'] };
  } else {
    await sleep(MOCK_DELAY * 0.7);
    feedback = JSON.parse(mockCritic());
    criticResult = mockResult(mockCritic(), draft.text);
  }

  const issuesText = (feedback.issues || []).map((issue) => `- ${issue}`).join('\n');
  const criticDisplay = [
    `**Score:** ${feedback.score}/10`,
    '',
    '**Issues found:**',
    issuesText || '- none'
  ].join('\n');

  yield {
    type: 'step_complete',
    step: { key: 'critique', nodeId: 'critic', title: 'Critic scores the draft', agent: 'Critic', output: criticDisplay, reasoning: criticResult.reasoning, usage: criticResult.usage, latencyMs: criticResult.latencyMs, model: criticResult.model, provider: criticResult.provider, prompt: criticPrompt, system: REFLECT_CRITIC_SYSTEM }
  };
  checkAborted(ctx.signal);

  yield { type: 'info', text: `🪞 Score ${feedback.score}/10 - below threshold 8.5, so the refiner gets one pass to fix ${Array.isArray(feedback.issues) ? feedback.issues.length : 0} issues.` };

  const refined = yield* emitStep({
    key: 'refine', nodeId: 'refiner', title: 'Refiner produces v2', agent: 'Refiner',
    system: REFLECT_REFINE_SYSTEM,
    prompt: () => `Improve this draft. Fix every listed issue.\n\nDraft:\n${draft.text}\n\nIssues:\n${issuesText}`,
    mock: mockRefined
  }, ctx);
  return refined.text;
}

async function* runReact(ctx) {
  const maxIterations = 5;
  yield { type: 'info', text: `ReAct: Thought → Action → Observation, grounded in real tool results. Max ${maxIterations} iterations.` };

  const history = [];
  let finalAnswer = null;

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    checkAborted(ctx.signal);
    yield { type: 'iteration', iteration, max: maxIterations };

    let decision;
    let thoughtResult;

    if (ctx.mode === 'live') {
      const system = REACT_SYSTEM(REACT_TOOL_CATALOG);
      const prompt = [
        `Question: ${ctx.input}`,
        '',
        history.length ? `Trajectory so far:\n${history.join('\n')}` : 'No tool calls yet.',
        '',
        'Decide the next step as JSON.'
      ].join('\n');
      thoughtResult = await completeLLM({ provider: ctx.llm.provider, model: ctx.llm.model, system, prompt, maxTokens: 500, disableThinking: true });
      decision = extractJson(thoughtResult.text);
      if (!decision) {
        finalAnswer = thoughtResult.text;
        yield { type: 'step_complete', step: { key: `iter-${iteration}`, nodeId: 'thought', title: `Thought ${iteration}`, agent: 'Agent', output: 'Model did not return JSON - treating response as the final answer.', usage: thoughtResult.usage, latencyMs: thoughtResult.latencyMs, model: thoughtResult.model, provider: thoughtResult.provider, prompt, system } };
        break;
      }
    } else {
      await sleep(MOCK_DELAY * 0.5);
      const scripted = MOCK_REACT_TRAJECTORY[iteration - 1];
      if (scripted) {
        decision = { ...scripted };
      } else {
        decision = {
          thought: 'All numbers are grounded in tool results now. I can state the final answer confidently.',
          action: 'finish',
          final: '**Answer:** running 3 agents on gpt-4o at 150k calls/day (800 in / 200 out tokens) costs about **$27,000 per month** (≈$600/day per agent, verified with the calculator and cost_estimator tools).'
        };
      }
      thoughtResult = mockResult(decision.thought, ctx.input);
    }

    yield { type: 'step_complete', step: { key: `thought-${iteration}`, nodeId: 'thought', title: `Thought ${iteration}`, agent: 'Agent', output: decision.thought, usage: thoughtResult.usage, latencyMs: thoughtResult.latencyMs, model: thoughtResult.model, provider: thoughtResult.provider } };

    if (decision.action === 'finish' || !decision.action) {
      finalAnswer = decision.final || decision.thought;
      yield { type: 'info', text: '✅ Agent is confident - finishing with the grounded answer.' };
      break;
    }

    yield { type: 'tool_call', call: { tool: decision.action, args: decision.args, nodeId: 'action' } };
    const toolResult = await runTool(decision.action, decision.args, ctx.mode);
    yield { type: 'tool_result', result: { tool: toolResult.tool, output: toolResult.output, isError: toolResult.isError, nodeId: 'observation' } };

    history.push(`Thought ${iteration}: ${decision.thought}`);
    history.push(`Action ${iteration}: ${decision.action}(${JSON.stringify(decision.args)})`);
    history.push(`Observation ${iteration}: ${toolResult.output}`);
  }

  if (finalAnswer == null) {
    finalAnswer = '**Max iterations reached.** The agent stopped after 5 steps without a confident answer - a real system would escalate here.';
    yield { type: 'info', text: '⚠️ Iteration cap hit - stopping the loop (guardrail against infinite ReAct cycles).' };
  }
  return finalAnswer;
}

/* ============ Public API ============ */

const RUNNERS = {
  single: runSingle,
  multi: runMulti,
  chaining: runChaining,
  routing: runRouting,
  parallelization: runParallelization,
  orchestrator: runOrchestrator,
  reflection: runReflection,
  react: runReact
};

export async function* runPattern(patternId, { input, mode = 'mock', llm = { provider: 'anthropic', model: 'claude-sonnet-5-5' }, signal, maxTokens = 1400 }) {
  const ctx = { input, mode, llm, signal, maxTokens };
  yield { type: 'run_start', patternId, mode, llm };

  const runner = RUNNERS[patternId];
  if (!runner) {
    yield { type: 'error', error: `Unknown pattern: ${patternId}` };
    return;
  }

  try {
    const output = yield* runner(ctx);
    yield { type: 'done', output };
  } catch (error) {
    if (error.name === 'AbortError') {
      yield { type: 'aborted' };
    } else {
      yield { type: 'error', error: error.message || 'Pattern execution failed' };
    }
  }
}

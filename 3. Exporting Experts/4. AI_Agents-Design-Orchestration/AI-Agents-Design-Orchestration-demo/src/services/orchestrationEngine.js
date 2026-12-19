/**
 * Orchestration Engine
 * Simulates multi-agent orchestration across the 4 topologies (sequential,
 * concurrent, handoff, group chat) and 3 control structures (centralized,
 * decentralized, federated), with guardrails, a shared blackboard and an
 * interactive human-in-the-loop approval gate. Runs in Mock or Live mode.
 */

import { completeLLM } from './llmService.js';
import { estimateTokens } from '../utils/metrics.js';
import { truncate } from '../utils/formatters.js';
import { getAgent } from '../constants/orchestrationConstants.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MOCK_DELAY = 600;

const checkAborted = (signal) => {
  if (signal?.aborted) {
    const error = new Error('Simulation cancelled');
    error.name = 'AbortError';
    throw error;
  }
};

const PHASES = ['plan', 'select', 'implement', 'assign', 'execute', 'share', 'optimize'];

/* ============ Mock content ============ */

const MOCK_AGENT_OUTPUT = {
  orchestrator: (task) => [
    '**🎼 Orchestration plan:**',
    `1. **Solution Architect** - design the approach for: ${truncate(task, 60)}`,
    '2. **Implementation Engineer** - execute the core changes',
    '3. **Security Reviewer** - verify safety before release',
    '4. **QA Engineer** - prove it works with tests',
    '5. **Comms Writer** - tell stakeholders what happened',
    '',
    'Execution order follows dependencies; results land on the shared blackboard.'
  ].join('\n'),
  architect: (task) => [
    '**🏗️ Architecture contribution:**',
    `- Proposed approach for "${truncate(task, 60)}": three components - ingest, transform, verify.`,
    '- Data flow: request -> validate -> transform -> verify -> response.',
    '- Trade-off: monolith simplicity vs. queue-based scaling - starting monolith, queue behind an interface.',
    '- Risk: transformation latency under burst load - needs a budget alert.'
  ].join('\n'),
  coder: (task) => [
    '**💻 Implementation contribution:**',
    '```js',
    'export async function run(job) {',
    '  const input = await validate(job);',
    '  const output = await transform(input);',
    '  return verify(output) ? ok(output) : escalate(job);',
    '}',
    '```',
    `- Change plan covers the core of: ${truncate(task, 60)}`,
    '- Flagged one ambiguity for the reviewer instead of guessing.'
  ].join('\n'),
  security: (task) => [
    '**🛡️ Security review:**',
    '- [HIGH] Input validation gap on the ingest path - patched with schema validation.',
    '- [MEDIUM] Secrets currently read from env at runtime - acceptable, add rotation.',
    '- [LOW] Verbose error messages could leak internals - trimmed in the response mapper.',
    '',
    `Verdict for "${truncate(task, 45)}": **APPROVED with the HIGH fix applied.**`
  ].join('\n'),
  qa: (task) => [
    '**🧪 QA contribution:**',
    '- Acceptance criteria: p99 < 400ms, zero failed validations, rollback < 15 min.',
    '- Test plan: 12 unit cases, 4 integration flows, 1 chaos drill (kill mid-transform).',
    `- Coverage gap found and closed for: ${truncate(task, 50)}`,
    '- Result: all green on the staging run.'
  ].join('\n'),
  sre: (task) => [
    '**🚨 Incident response:**',
    `- Impact assessment for "${truncate(task, 55)}": checkout p99 at 4s, conversion down ~12%.`,
    '- Immediate mitigation: rolled back release 2.4 to 2.3 - latency recovering.',
    '- Next diagnostics: diff the middleware config; check connection-pool saturation.',
    '- Status page updated; stakeholders notified every 30 minutes.'
  ].join('\n'),
  docs: (task) => [
    '**📝 Stakeholder update:**',
    `**What happened:** work on "${truncate(task, 55)}" completed its pipeline today.`,
    '**What we did:** architecture agreed, implementation reviewed, security approved, QA green.',
    '**What happens next:** release train deploys tomorrow 09:00 with a canary at 10% for 15 minutes.',
    '',
    '_Tone: calm, factual, no blame._'
  ].join('\n')
};

const mockConsensusOutput = (task) => [
  '**🗳️ Decentralized consensus (peer vote):**',
  '- Architecture proposal: 4/5 agents in favor (architect, coder, qa, docs).',
  '- Security raised one condition: ship the HIGH fix first - accepted unanimously.',
  '- SRE abstained (incident focus) but raised no objection.',
  '',
  `**Consensus reached on:** ${truncate(task, 60)} - proceed with the conditional fix.`
].join('\n');

const mockLessons = () => [
  '**📈 Lessons captured for the next run:**',
  '- Parallel execution cut wall time ~45% vs. sequential on the same roster.',
  '- The security gate caught a HIGH issue before release - keep it mandatory.',
  '- One worker needed a clarification round: pre-assign interfaces next time to remove it.'
].join('\n');

const MOCK_STEP_OUTPUT = {
  consensus: mockConsensusOutput,
  lessons: mockLessons
};

/* ============ Live-mode prompts ============ */

const ORCHESTRATOR_PLAN_SYSTEM = 'You are the orchestrator agent of a specialist team. Given the task and the roster, produce a short numbered execution plan: one line per agent, in execution order. Under 120 words. Plain markdown.';

const SYNTHESIS_SYSTEM = 'You are the orchestrator synthesizing the final result. Combine the agent contributions into one clear outcome summary for the original task: what was decided, what was done, what happens next. Under 150 words, markdown.';

const CONSENSUS_SYSTEM = 'You are facilitating a peer consensus among equal agents. Given all contributions, state the consensus decision, the vote outcome, and any conditions. Under 120 words.';

const LESSONS_SYSTEM = 'You are the optimization step of an orchestration run. Given the run summary, list 3 concrete lessons that would make the next run better. One bullet each.';

/* ============ Engine core ============ */

const agentComplete = async (ctx, agent, prompt, system, mockKey) => {
  checkAborted(ctx.signal);
  if (ctx.mode === 'live') {
    // Provider and model must resolve as a PAIR: a per-agent provider override
    // never inherits the global model (it belongs to another provider's API).
    // An empty override model is sent as undefined so the proxy falls back to
    // that provider's own default model.
    const result = await completeLLM({
      provider: agent.provider || ctx.llm.provider,
      model: (agent.provider ? agent.model : ctx.llm.model) || undefined,
      system: system || agent.instructions,
      prompt,
      maxTokens: 900
    });
    return result;
  }
  await sleep(MOCK_DELAY * (0.75 + Math.random() * 0.6));
  const mockFn = (mockKey && MOCK_STEP_OUTPUT[mockKey]) || MOCK_AGENT_OUTPUT[agent.id] || MOCK_AGENT_OUTPUT.architect;
  const text = mockFn(ctx.task);
  return {
    provider: 'simulation',
    model: agent.provider && agent.provider !== ctx.llm.provider ? `mock (${agent.provider})` : 'mock',
    text,
    reasoning: null,
    usage: { inputTokens: estimateTokens(ctx.task) + 80, outputTokens: estimateTokens(text) },
    latencyMs: 350 + Math.round(Math.random() * 300)
  };
};

const recordMetrics = (ctx, result) => {
  ctx.metrics.llmCalls += 1;
  ctx.metrics.inputTokens += result.usage?.inputTokens || 0;
  ctx.metrics.outputTokens += result.usage?.outputTokens || 0;
  ctx.metrics.latencyMs += result.latencyMs || 0;
};

async function* emitAgentStep(ctx, agent, prompt, system, titleOverride, mockKey) {
  const title = titleOverride || `${agent.name} executes`;
  yield { type: 'step_start', step: { key: `${agent.id}-${ctx.metrics.steps + 1}`, agentId: agent.id, title } };

  const result = await agentComplete(ctx, agent, prompt, system, mockKey);
  checkAborted(ctx.signal);
  recordMetrics(ctx, result);
  ctx.metrics.steps += 1;

  yield {
    type: 'step_complete',
    step: {
      key: `${agent.id}-${ctx.metrics.steps}`,
      agentId: agent.id,
      title,
      output: result.text,
      reasoning: result.reasoning,
      usage: result.usage,
      latencyMs: result.latencyMs,
      model: result.model,
      provider: result.provider,
      prompt,
      system: system || agent.instructions
    }
  };
  return result;
}

const policyChecks = (ctx) => {
  const checks = [
    { name: 'Content policy', detail: 'No restricted content in the latest contributions.', passed: true },
    { name: 'Token budget', detail: `${ctx.metrics.inputTokens + ctx.metrics.outputTokens} / ${ctx.guardrails.tokenBudget} tokens used.`, passed: (ctx.metrics.inputTokens + ctx.metrics.outputTokens) <= ctx.guardrails.tokenBudget },
    { name: 'Data exfiltration scan', detail: 'No sensitive fields detected in agent outputs.', passed: true }
  ];
  return checks;
};

async function* yieldPolicyChecks(ctx, label) {
  if (!ctx.guardrails.policyCheck) return;
  for (const check of policyChecks(ctx)) {
    yield { type: 'policy', check: { ...check, label } };
    if (!check.passed) {
      yield { type: 'guardrail', guardrail: { name: 'Policy engine halt', detail: `${check.name} failed: ${check.detail} The federated policy layer stopped the run.`, triggered: true } };
      ctx.halted = true;
      return;
    }
  }
}

function* checkBudgets(ctx) {
  if (ctx.metrics.steps > ctx.guardrails.maxSteps) {
    yield { type: 'guardrail', guardrail: { name: 'Step budget', detail: `Run exceeded ${ctx.guardrails.maxSteps} steps and was halted.`, triggered: true } };
    ctx.halted = true;
  } else if (ctx.metrics.inputTokens + ctx.metrics.outputTokens > ctx.guardrails.tokenBudget) {
    yield { type: 'guardrail', guardrail: { name: 'Token budget', detail: `Run exceeded ${ctx.guardrails.tokenBudget} tokens and was halted.`, triggered: true } };
    ctx.halted = true;
  }
}

const hitlGate = (title, agent, draft, reason) => ({ type: 'hitl_request', gate: { title, agent, draft, reason } });

/* ============ Topology executions ============ */

async function* executeSequential(ctx, workers) {
  yield { type: 'info', text: `⛓️ Sequential: ${workers.length} agents in strict order - total time is the sum of all steps.` };

  let carry = ctx.task;
  for (const worker of workers) {
    checkAborted(ctx.signal);
    yield { type: 'message', message: { from: 'orchestrator', to: worker.id, kind: ctx.control === 'centralized' ? 'task' : 'relay', text: `Task hand-off: ${truncate(carry, 60)}` } };

    const result = yield* emitAgentStep(ctx, worker, `Shared task: ${ctx.task}\n\nPrevious agent output:\n${carry}`, worker.instructions, `${worker.name} runs in sequence`);
    carry = result.text;
    ctx.blackboard.contributions[worker.id] = result.text;
    yield { type: 'blackboard', blackboard: ctx.blackboard };

    yield { type: 'message', message: { from: worker.id, to: 'orchestrator', kind: 'result', text: `Result posted: ${truncate(result.text, 60)}` } };
    yield* yieldPolicyChecks(ctx, `after ${worker.name}`);
    if (ctx.halted) return carry;
    yield* checkBudgets(ctx);
    if (ctx.halted) return carry;
  }
  return carry;
}

async function* executeConcurrent(ctx, workers) {
  yield { type: 'info', text: `⚡ Concurrent: ${workers.length} agents run simultaneously - wall time approaches the slowest agent.` };

  for (const worker of workers) {
    yield { type: 'step_start', step: { key: `${worker.id}-par`, agentId: worker.id, title: `${worker.name} (parallel)`, parallel: true } };
    yield { type: 'message', message: { from: 'orchestrator', to: worker.id, kind: 'task', text: `Parallel task: ${truncate(ctx.task, 60)}` } };
  }

  const parallelStart = Date.now();
  const results = await Promise.all(workers.map((worker) => agentComplete(ctx, worker, `Shared task: ${ctx.task}`, worker.instructions)));
  checkAborted(ctx.signal);
  const wallMs = Date.now() - parallelStart;

  for (let i = 0; i < workers.length; i++) {
    const worker = workers[i];
    const result = results[i];
    recordMetrics(ctx, result);
    ctx.metrics.steps += 1;
    ctx.blackboard.contributions[worker.id] = result.text;
    yield {
      type: 'step_complete',
      step: { key: `${worker.id}-par`, agentId: worker.id, title: `${worker.name} (parallel)`, parallel: true, output: result.text, reasoning: result.reasoning, usage: result.usage, latencyMs: result.latencyMs, model: result.model, provider: result.provider, prompt: `Shared task: ${ctx.task}`, system: worker.instructions }
    };
    yield { type: 'message', message: { from: worker.id, to: 'orchestrator', kind: 'result', text: `Result posted: ${truncate(result.text, 60)}` } };
  }

  ctx.parallelSpeedup = results.reduce((sum, r) => sum + (r.latencyMs || 0), 0) / Math.max(1, wallMs);
  yield { type: 'blackboard', blackboard: ctx.blackboard };
  yield { type: 'info', text: `🧮 Parallel speedup: ${ctx.parallelSpeedup.toFixed(1)}x (sum of agent latencies / wall time).` };
  yield* yieldPolicyChecks(ctx, 'after parallel wave');
  yield* checkBudgets(ctx);
  return workers.map((w) => ctx.blackboard.contributions[w.id]).join('\n\n');
}

async function* executeHandoff(ctx, workers) {
  yield { type: 'info', text: `🏃 Handoff: control passes like a baton - with a human approval gate at the critical step.` };

  let carry = ctx.task;
  for (let i = 0; i < workers.length; i++) {
    const worker = workers[i];
    checkAborted(ctx.signal);

    const prev = i === 0 ? 'orchestrator' : workers[i - 1].id;
    yield { type: 'message', message: { from: prev, to: worker.id, kind: 'handoff', text: `Baton pass: ${truncate(carry, 60)}` } };

    const isGateStep = i === Math.min(1, workers.length - 1);
    const result = yield* emitAgentStep(ctx, worker, `Task in flight: ${ctx.task}\n\nIncoming work from the previous agent:\n${carry}`, worker.instructions, `${worker.name} receives the baton`);
    carry = result.text;
    ctx.blackboard.contributions[worker.id] = result.text;
    yield { type: 'blackboard', blackboard: ctx.blackboard };

    if (isGateStep && ctx.guardrails.hitl) {
      yield* yieldPolicyChecks(ctx, `pre-gate (${worker.name})`);
      const decision = yield hitlGate(`Human approval gate - ${worker.name}`, worker.name, carry, 'The handoff pattern requires a human sign-off before the baton continues. Approve to continue, or request a revision.');
      if (decision && decision.approved) {
        yield { type: 'info', text: '✅ Human approved - the baton continues to the next agent.' };
        ctx.blackboard.decisions.push(`HITL: approved ${worker.name} output`);
      } else {
        const feedback = decision?.feedback || 'Tighten the output and fix the flagged concerns.';
        yield { type: 'info', text: `🔄 Human requested a revision: "${truncate(feedback, 80)}" - re-running ${worker.name} once.` };
        const revised = yield* emitAgentStep(ctx, worker, `Your previous output was returned by the human reviewer with this feedback:\n"${feedback}"\n\nPrevious output:\n${carry}\n\nProduce the corrected version.`, worker.instructions, `${worker.name} revises the baton`);
        carry = revised.text;
        ctx.blackboard.contributions[worker.id] = revised.text;
        ctx.blackboard.decisions.push(`HITL: revision requested for ${worker.name}`);
        yield { type: 'blackboard', blackboard: ctx.blackboard };
      }
    }

    yield* checkBudgets(ctx);
    if (ctx.halted) return carry;
  }
  return carry;
}

async function* executeGroupChat(ctx, workers) {
  const rounds = 2;
  yield { type: 'info', text: `💬 Group chat: ${workers.length} specialists reason together in a shared context over ${rounds} rounds, mediated by the orchestrator.` };

  for (let round = 1; round <= rounds; round++) {
    yield { type: 'info', text: `— Round ${round}/${rounds} —` };
    for (const worker of workers) {
      checkAborted(ctx.signal);
      const contextSummary = JSON.stringify(ctx.blackboard.contributions, null, 0).slice(0, 1200);
      const addressee = ctx.control === 'decentralized'
        ? workers.find((w) => w.id !== worker.id)
        : null;

      if (addressee) {
        yield { type: 'message', message: { from: worker.id, to: addressee.id, kind: 'peer', text: `Round ${round} contribution to peer` } };
      } else {
        yield { type: 'message', message: { from: worker.id, to: 'orchestrator', kind: 'relay', text: `Round ${round} contribution to shared context` } };
      }

      const result = yield* emitAgentStep(ctx, worker, `Group discussion - task: ${ctx.task}\n\nShared context so far (round ${round}):\n${contextSummary}\n\nReact to the other agents' contributions: agree, disagree with a reason, or add what is missing. Be brief (3-4 bullets).`, worker.instructions, `${worker.name} speaks (round ${round})`);
      ctx.blackboard.contributions[`${worker.id}-r${round}`] = result.text;
      yield { type: 'blackboard', blackboard: ctx.blackboard };
      yield* yieldPolicyChecks(ctx, `round ${round} - ${worker.name}`);
      if (ctx.halted) return;
      yield* checkBudgets(ctx);
      if (ctx.halted) return;
    }
  }
  return workers.map((w) => ctx.blackboard.contributions[`${w.id}-r${rounds}`]).join('\n\n');
}

/* ============ Main runner ============ */

export async function* runOrchestration(config, { mode = 'mock', llm = { provider: 'anthropic', model: 'claude-sonnet-5-5' }, signal }) {
  const workers = config.roster
    .filter((a) => a.enabled && a.id !== 'orchestrator')
    .map((a) => ({ ...getAgent(a.id), ...a }));

  const orchestratorEntry = config.roster.find((a) => a.id === 'orchestrator');
  const orchestrator = { ...(orchestratorEntry ? { ...getAgent('orchestrator'), ...orchestratorEntry } : getAgent('orchestrator')), enabled: true };

  const ctx = {
    ...config,
    mode,
    llm,
    signal,
    workers,
    orchestrator,
    blackboard: {
      task: config.task,
      plan: null,
      contributions: {},
      decisions: [],
      lessons: []
    },
    metrics: { steps: 0, llmCalls: 0, inputTokens: 0, outputTokens: 0, latencyMs: 0 },
    parallelSpeedup: null,
    halted: false
  };

  const startedAt = Date.now();

  yield { type: 'run_start', config: { topology: config.topology, control: config.control, scenario: config.scenarioId, workers: workers.length, mode, llm }, agents: [orchestrator, ...workers] };
  checkAborted(signal);

  try {
    // Plan
    yield { type: 'phase', phase: 'plan' };
    const planResult = yield* emitAgentStep(ctx, orchestrator, `Team roster: ${[orchestrator, ...workers].map((a) => a.name).join(', ')}\n\nTask: ${config.task}`, ORCHESTRATOR_PLAN_SYSTEM, 'Orchestrator plans the run');
    ctx.blackboard.plan = planResult.text;
    yield { type: 'blackboard', blackboard: ctx.blackboard };
    yield { type: 'message', message: { from: 'user', to: 'orchestrator', kind: 'task', text: `Goal: ${truncate(config.task, 70)}` } };

    // Select
    yield { type: 'phase', phase: 'select' };
    yield { type: 'info', text: `🎯 Selected ${workers.length} specialists: ${workers.map((w) => w.name).join(', ')}.` };

    // Implement
    yield { type: 'phase', phase: 'implement' };
    yield { type: 'info', text: `🏗️ Framework armed - topology: ${config.topology}, control: ${config.control}, guardrails: max ${config.guardrails.maxSteps} steps / ${config.guardrails.tokenBudget.toLocaleString()} tokens${config.guardrails.policyCheck ? ' + policy engine' : ''}${config.guardrails.hitl ? ' + HITL gate' : ''}.` };

    // Assign
    yield { type: 'phase', phase: 'assign' };
    for (const worker of workers) {
      yield { type: 'message', message: { from: 'orchestrator', to: worker.id, kind: 'assign', text: `Assigned: ${truncate(planResult.text, 90)}` } };
    }
    yield* yieldPolicyChecks(ctx, 'assignment');

    // Execute
    yield { type: 'phase', phase: 'execute' };
    let combined;
    switch (config.topology) {
      case 'concurrent': combined = yield* executeConcurrent(ctx, workers); break;
      case 'handoff': combined = yield* executeHandoff(ctx, workers); break;
      case 'groupchat': combined = yield* executeGroupChat(ctx, workers); break;
      default: combined = yield* executeSequential(ctx, workers);
    }
    checkAborted(signal);

    // Share
    yield { type: 'phase', phase: 'share' };
    yield { type: 'blackboard', blackboard: ctx.blackboard };
    yield { type: 'info', text: '🔄 All results are on the shared blackboard - data flow is complete and auditable.' };

    if (ctx.guardrails.hitl && config.topology !== 'handoff') {
      const decision = yield hitlGate('Human approval - final output', 'Orchestrator', truncate(combined, 400), 'A human signs off on the synthesized result before it is released.');
      if (decision && decision.approved) {
        yield { type: 'info', text: '✅ Human approved the final output.' };
        ctx.blackboard.decisions.push('HITL: final output approved');
      } else {
        yield { type: 'info', text: `🛑 Human rejected the final output: "${truncate(decision?.feedback || '', 80)}" - halting before release.` };
        ctx.blackboard.decisions.push('HITL: final output rejected');
        yield { type: 'done', output: '**Run halted by human reviewer.** No output was released.', metrics: buildMetrics(ctx, startedAt) };
        return;
      }
    }

    if (ctx.halted) {
      yield { type: 'done', output: '**Run halted by a guardrail.** Check the trace for which budget or policy stopped the orchestration.', metrics: buildMetrics(ctx, startedAt) };
      return;
    }

    // Optimize
    yield { type: 'phase', phase: 'optimize' };
    let finalOutput;
    if (config.control === 'decentralized') {
      const consensusResult = yield* emitAgentStep(ctx, orchestrator, `Peer contributions to reach consensus on:\n${config.task}\n\n${combined}`, CONSENSUS_SYSTEM, 'Peer consensus (decentralized)', 'consensus');
      finalOutput = consensusResult.text;
    } else {
      const synthesisResult = yield* emitAgentStep(ctx, orchestrator, `Original task: ${config.task}\n\nAgent contributions:\n${combined}`, SYNTHESIS_SYSTEM, 'Orchestrator synthesizes the result');
      finalOutput = synthesisResult.text;
    }

    const lessonsResult = yield* emitAgentStep(ctx, orchestrator, `Run summary - task: ${config.task}\nTopology: ${config.topology}. Control: ${config.control}.\nSteps: ${ctx.metrics.steps}. Tokens: ${ctx.metrics.inputTokens + ctx.metrics.outputTokens}.\n\nContributions digest:\n${truncate(combined, 800)}`, LESSONS_SYSTEM, 'Optimize: lessons learned', 'lessons');
    ctx.blackboard.lessons = lessonsResult.text;
    yield { type: 'blackboard', blackboard: ctx.blackboard };

    yield { type: 'done', output: finalOutput, metrics: buildMetrics(ctx, startedAt) };
  } catch (error) {
    if (error.name === 'AbortError') {
      yield { type: 'aborted' };
    } else {
      yield { type: 'error', error: error.message || 'Orchestration failed' };
    }
  }
}

const buildMetrics = (ctx, startedAt) => ({
  steps: ctx.metrics.steps,
  llmCalls: ctx.metrics.llmCalls,
  inputTokens: ctx.metrics.inputTokens,
  outputTokens: ctx.metrics.outputTokens,
  latencyMs: ctx.metrics.latencyMs,
  wallMs: Date.now() - startedAt,
  parallelSpeedup: ctx.parallelSpeedup,
  topology: ctx.topology,
  control: ctx.control
});

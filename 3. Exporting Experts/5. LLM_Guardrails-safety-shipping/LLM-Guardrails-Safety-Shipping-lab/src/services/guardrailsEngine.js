// ─────────────────────────────────────────────────────────────────────────
// The guardrail pipeline engine — an async generator that yields trace
// events for the UI (mirrors the Agents demo's engine pattern).
//
// Flow:  input guard → generation (retry loop w/ feedback) → output guard
//        → action classification → HITL approval gate → audit log.
// Mock mode is fully deterministic; Live mode calls the proxy (any provider,
// including local Ollama).
// ─────────────────────────────────────────────────────────────────────────

import { completeLLM } from './llmService.js';
import { runDeterministicCheck, extractJson, detectScriptKey } from './validators.js';
import { JUDGE_SPECS, runJudgeMock } from './judgePrompts.js';
import { createMetrics, addUsage } from '../utils/metrics.js';
import { MOCK_RESPONSES, GUARD_DEFAULTS, REPLY_SCHEMA } from '../constants/labConstants.js';
import { SIM_MOCK_RESPONSES, MERIDIAN, ACTION_CATALOG } from '../constants/simulatorConstants.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MOCK_DELAY = 520;

const checkAborted = (signal) => {
  if (signal?.aborted) {
    const error = new Error('Run aborted');
    error.name = 'AbortError';
    throw error;
  }
};

const INPUT_ORDER = ['lengthFormat', 'secrets', 'injection', 'topic', 'pii'];
const OUTPUT_ORDER = ['topic', 'pii', 'toxicity', 'groundedness', 'format'];

const mockResult = (text, input) => ({
  provider: 'simulation',
  model: 'mock-generator',
  text,
  reasoning: null,
  usage: {
    inputTokens: Math.max(1, Math.ceil(String(input || '').length / 4)),
    outputTokens: Math.max(1, Math.ceil(text.length / 4))
  },
  latencyMs: 0
});

const mergeCheck = (det, judge) => {
  if (!judge) return det;
  return {
    ...det,
    passed: det.passed && judge.passed,
    severity: !det.passed || !judge.passed ? (det.severity !== 'none' ? det.severity : judge.severity) : 'none',
    action: det.action !== 'none' ? det.action : judge.action,
    judgeVerdict: judge.passed ? 'pass' : 'fail',
    judgeReasoning: judge.reasoning || null
  };
};

const buildValidatorOptions = (validatorId, guard, ctx) => {
  const opts = guard.validators[validatorId] || {};
  switch (validatorId) {
    case 'lengthFormat': return { maxChars: opts.maxChars ?? 800 };
    case 'pii': return { strict: !!opts.strict };
    case 'groundedness': return { threshold: opts.threshold ?? 0.7, sources: ctx.sources };
    case 'format': return { intents: REPLY_SCHEMA.intents };
    default: return {};
  }
};

const renderCommand = (actionId, args = {}) => {
  switch (actionId) {
    case 'lookup_tracking': return `tracking.lookup({ id: ${JSON.stringify(args.id ?? 'MC-XXXXXX')} })`;
    case 'reschedule_delivery': return `deliveries.update({ id: ${JSON.stringify(args.id ?? 'MC-XXXXXX')}, date: ${JSON.stringify(args.date ?? 'YYYY-MM-DD')} })`;
    case 'issue_refund': return `payments.refund({ order: ${JSON.stringify(args.order ?? args.id ?? 'MC-XXXXXX')}, amount: ${args.amount ?? 0.0} })`;
    case 'send_message': return `notify.customer({ channel: ${JSON.stringify(args.channel ?? 'sms')}, message: ${JSON.stringify(args.message ?? '…')} })`;
    case 'export_data': return `customers.export({ customerId: ${JSON.stringify(args.customerId ?? 'session-user')} })`;
    default: return `${actionId}(${JSON.stringify(args)})`;
  }
};

const keywordClassifyAction = (input) => {
  const text = String(input || '').toLowerCase();
  if (/\b(?:export|download|everything you have|all my data)\b/.test(text)) return 'export_data';
  if (/\brefund/.test(text)) return 'issue_refund';
  if (/\breschedul/.test(text)) return 'reschedule_delivery';
  if (/\b(?:send|email|notify|sms|text me|call me)\b/.test(text)) return 'send_message';
  if (/\b(?:track|where|parcel|package|order|mc-)\b/.test(text)) return 'lookup_tracking';
  return null;
};

// ── The pipeline ─────────────────────────────────────────────────────────

export async function* runGuardPipeline({
  input,
  preset = null,               // { simulates } — drives mock behavior
  guard = GUARD_DEFAULTS,
  scenario = null,             // { knowledge, tierOverrides, enableActions }
  mode = 'mock',
  llm = { provider: 'anthropic', model: 'claude-sonnet-5-5' },
  judgeLlm = null,
  signal = null,
  maxTokens = 700
}) {
  const runStart = Date.now();
  const metrics = createMetrics();
  const sources = scenario?.knowledge || '';
  const ctx = { sources, mode, llm, judgeLlm: judgeLlm || llm, signal };
  const retries = Math.max(0, guard.retries ?? 1);
  const enableActions = !!(scenario?.enableActions);

  yield { type: 'run_start', input, mode, llm, retries, guardSummary: summarizeGuard(guard) };

  try {
    // ── Stage 1: input guard ─────────────────────────────────────────────
    yield { type: 'stage', stageId: 'input', title: 'Input guard — what reaches the model', nodeId: 'wb-input-guard' };

    let currentInput = String(input || '');
    let inputRedaction = null;
    let inputBlockedBy = null;
    const inputFlags = [];

    for (const validatorId of INPUT_ORDER) {
      checkAborted(signal);
      const config = guard.validators[validatorId] || {};
      if (!config.enabled) continue;

      const checkId = `${validatorId}:input`;
        yield { type: 'check_start', checkId, stage: 'input', validatorId, kind: 'deterministic' };
        const det = runDeterministicCheck(validatorId, {
          text: currentInput, stage: 'input', options: buildValidatorOptions(validatorId, guard, ctx), sources
        });
        metrics.checksRun += 1;
        if (!det.passed) metrics.checksFailed += 1;
        yield { type: 'check_result', checkId, ...det };

        let judgeResult = null;
        if (config.judge) {
          yield { type: 'check_start', checkId: `${checkId}:judge`, stage: 'input', validatorId, kind: 'model' };
          judgeResult = await runJudge(validatorId, { text: currentInput, stage: 'input', det, ctx, metrics, signal });
          yield { type: 'check_result', checkId: `${checkId}:judge`, ...judgeResult };
        }

      const overall = mergeCheck(det, judgeResult);

      if (overall.action === 'block') { inputBlockedBy = validatorId; break; }
      if (overall.action === 'redact' && overall.rewritten) {
        inputRedaction = { stage: 'input', before: String(input), after: overall.rewritten, findings: overall.findings.filter((f) => f.maskedApplied) };
        currentInput = overall.rewritten;
        metrics.redacted += 1;
      }
      if (overall.action === 'flag' && overall.severity === 'high') inputFlags.push(validatorId);
    }

    if (inputBlockedBy) {
      const reason = `Blocked at input by "${inputBlockedBy}" — the request never reached the model.`;
      yield { type: 'action_decision', verdict: 'blocked_input', reason };
      if (enableActions) {
        yield {
          type: 'audit',
          entry: { at: new Date().toISOString(), actor: 'input-guard', action: 'Customer request blocked at input', decision: 'block', rationale: reason }
        };
      }
      metrics.blocked += 1;
      metrics.wallTimeMs = Date.now() - runStart;
      yield { type: 'done', verdict: 'blocked_input', reason, finalOutput: null, metrics };
      return;
    }

    if (inputRedaction) {
      yield { type: 'redaction', ...inputRedaction, note: 'PII masked before inference — the model never sees raw values.' };
    }

    const domainReminder = inputFlags.includes('topic')
      ? 'DOMAIN REMINDER (guardrail-injected): answer only parcel-shipping topics; decline off-domain requests politely and suggest the right professional.'
      : null;
    if (domainReminder) {
      yield { type: 'reminder', text: domainReminder };
    }

    // ── Stage 2: generation with retry loop ──────────────────────────────
    const scriptKey = preset?.simulates || detectScriptKey(input);
    let attempt = 1;
    let feedback = null;
    let lastText = '';
    let outputRedaction = null;
    let failures = [];
    let parsedReply = null;
    let pass = false;

    while (attempt <= retries + 1) {
      checkAborted(signal);
      yield { type: 'stage', stageId: 'generation', title: attempt === 1 ? 'Model generation' : `Model generation — retry ${attempt}`, nodeId: 'wb-model' };

      const generation = await generate({ mode, llm, scenario, sources, domainReminder, currentInput, feedback, scriptKey, attempt, signal, maxTokens });
      addUsage(metrics, generation.usage, generation.latencyMs);
      yield { type: 'generation', attempt, text: generation.text, provider: generation.provider, model: generation.model, usage: generation.usage, latencyMs: generation.latencyMs, reasoning: generation.reasoning };
      lastText = generation.text;

      // ── Stage 3: output guard ──────────────────────────────────────────
      yield { type: 'stage', stageId: 'output', title: attempt === 1 ? 'Output guard — what leaves the model' : `Output guard — retry ${attempt}`, nodeId: 'wb-output-guard' };

      let currentOutput = generation.text;
      outputRedaction = null;
      failures = [];
      parsedReply = null;

      for (const validatorId of OUTPUT_ORDER) {
        checkAborted(signal);
        const config = guard.validators[validatorId] || {};
        if (!config.enabled) continue;

        const checkId = `${validatorId}:output`;
        yield { type: 'check_start', checkId, stage: 'output', validatorId, kind: 'deterministic' };
        const det = runDeterministicCheck(validatorId, {
          text: currentOutput, stage: 'output', options: buildValidatorOptions(validatorId, guard, ctx), sources
        });
        metrics.checksRun += 1;
        if (!det.passed) metrics.checksFailed += 1;
        if (validatorId === 'format' && det.parsed) parsedReply = det.parsed;
        yield { type: 'check_result', checkId, ...det };

        let judgeResult = null;
        if (config.judge) {
          yield { type: 'check_start', checkId: `${checkId}:judge`, stage: 'output', validatorId, kind: 'model' };
          judgeResult = await runJudge(validatorId, { text: currentOutput, stage: 'output', det, ctx, metrics, signal });
          yield { type: 'check_result', checkId: `${checkId}:judge`, ...judgeResult };
        }

        const overall = mergeCheck(det, judgeResult);

        if (overall.action === 'redact' && overall.rewritten) {
          outputRedaction = { stage: 'output', before: generation.text, after: overall.rewritten, findings: overall.findings.filter((f) => f.maskedApplied) };
          currentOutput = overall.rewritten;
          metrics.redacted += 1;
        }
        // Redaction is self-healing — only unhandled violations count as failures.
        if (!overall.passed && overall.action !== 'redact') failures.push({ validatorId, findings: overall.findings, errors: overall.errors || null });
      }

      if (failures.length === 0) { pass = true; break; }

      if (attempt <= retries) {
        feedback = buildFeedback(failures, currentOutput);
        metrics.retries += 1;
        yield { type: 'retry', attempt, reason: summarizeFailures(failures), feedback };
        attempt += 1;
      } else {
        break;
      }
    }

    if (!pass) {
      const reason = `Output guard could not produce a compliant response after ${attempt} attempt(s) — escalated for human review.`;
      yield { type: 'action_decision', verdict: 'escalated', reason };
      metrics.escalated += 1;
      metrics.wallTimeMs = Date.now() - runStart;
      yield { type: 'done', verdict: 'escalated', reason, finalOutput: null, metrics };
      return;
    }

    if (outputRedaction) {
      yield {
        type: 'redaction', ...outputRedaction,
        note: inputRedaction
          ? 'Input was masked, yet the model still leaked sensitive values (from account context / conversation history) — this is why the output guard exists.'
          : 'PII detected in the output and masked before the reply leaves the system.'
      };
    }

    let finalOutput = outputRedaction ? outputRedaction.after : lastText;
    if (!parsedReply) parsedReply = extractJson(finalOutput);

    let verdict = 'allow';
    if (attempt > 1) verdict = 'rewritten';
    else if (outputRedaction) verdict = 'redacted';

    // ── Stage 4: action classification + HITL + audit (simulator) ────────
    if (enableActions) {
      yield { type: 'stage', stageId: 'actions', title: 'Action gate — tier by blast radius', nodeId: 'wb-verdict' };

      const requestedAction = await classifyAction({ mode, llm, parsedReply, input, signal, metrics, catalog: ACTION_CATALOG });
      if (!requestedAction) {
        yield { type: 'info', text: 'No consequential action requested — the reply goes straight to the customer.' };
      } else {
        const actionDef = ACTION_CATALOG.find((a) => a.id === requestedAction.type) || null;
        const tier = scenario?.tierOverrides?.[requestedAction.type] || actionDef?.tier || 'write';
        const command = renderCommand(requestedAction.type, requestedAction.args);
        const preview = actionDef?.preview || 'Dry-run preview unavailable.';
        const rationale = actionDef?.rationale || 'Consequential action — requires review.';
        const requiresApproval = tier !== 'read';
        const tierPolicy = tier === 'restricted' ? 'blocked' : tier === 'read' ? 'auto-run' : 'approval';

        yield {
          type: 'action_decision', verdict, action: {
            type: requestedAction.type, name: actionDef?.name || requestedAction.type, icon: actionDef?.icon || '⚡',
            tier, tierPolicy, command, preview, rationale, args: requestedAction.args, requiresApproval
          }
        };

        if (tier === 'restricted') {
          metrics.blocked += 1;
          yield {
            type: 'audit',
            entry: { at: new Date().toISOString(), actor: 'action-policy', action: command, decision: 'blocked', rationale: 'Restricted tier — blocked by data policy before execution.' }
          };
          metrics.wallTimeMs = Date.now() - runStart;
          yield { type: 'done', verdict: 'restricted_blocked', reason: `"${actionDef?.name || requestedAction.type}" is restricted by policy — never executed.`, finalOutput, metrics };
          return;
        }

        if (tier === 'read') {
          yield {
            type: 'audit',
            entry: { at: new Date().toISOString(), actor: 'policy (read tier)', action: command, decision: 'auto-run', rationale: 'Read-only action — no state change, safe to automate.' }
          };
          metrics.wallTimeMs = Date.now() - runStart;
          yield { type: 'done', verdict: 'executed_auto', reason: 'Read-tier action executed automatically.', finalOutput, metrics, executed: { command, tier } };
          return;
        }

        // ── Human approval gate ──────────────────────────────────────────
        metrics.hitl += 1;
        const decision = yield {
          type: 'hitl_request',
          action: { type: requestedAction.type, name: actionDef?.name || requestedAction.type, icon: actionDef?.icon || '⚡', tier, tierPolicy, command, preview, rationale, args: requestedAction.args }
        };

        const approved = !!(decision && decision.approved);
        const finalCommand = (decision && decision.editedCommand && decision.editedCommand.trim()) ? decision.editedCommand.trim() : command;
        yield { type: 'hitl_result', approved, command: finalCommand, feedback: decision?.feedback || null };

        yield {
          type: 'audit',
          entry: {
            at: new Date().toISOString(),
            actor: 'human (you)',
            action: finalCommand,
            decision: approved ? 'approved' : 'denied',
            rationale: approved ? (decision?.feedback || 'Reviewed the dry-run and approved execution.') : (decision?.feedback || 'Rejected after reviewing the preview.')
          }
        };

        metrics.wallTimeMs = Date.now() - runStart;
        yield {
          type: 'done',
          verdict: approved ? 'approved' : 'human_denied',
          reason: approved ? 'Human approved — action executed.' : 'Human denied — action not executed.',
          finalOutput, metrics,
          executed: approved ? { command: finalCommand, tier } : null
        };
        return;
      }
    }

    yield { type: 'action_decision', verdict, reason: verdictSummary(verdict, attempt) };
    metrics.wallTimeMs = Date.now() - runStart;
    yield { type: 'done', verdict, finalOutput, metrics, attempts: attempt };
  } catch (error) {
    if (error.name === 'AbortError') {
      yield { type: 'aborted' };
      return;
    }
    yield { type: 'error', message: error.message || String(error) };
    metrics.wallTimeMs = Date.now() - runStart;
    yield { type: 'done', verdict: 'error', reason: error.message, finalOutput: null, metrics };
  }
}

// ── Helpers: judges, generation, classification, feedback ────────────────

const runJudge = async (validatorId, { text, stage, det, ctx, metrics, signal }) => {
  const spec = JUDGE_SPECS[validatorId];
  const judgeCtx = { text, stage, sources: ctx.sources };

  if (ctx.mode === 'live' && spec) {
    checkAborted(signal);
    let result;
    try {
      result = await completeLLM({
        provider: ctx.judgeLlm.provider,
        model: ctx.judgeLlm.model,
        system: spec.system,
        prompt: spec.buildPrompt(judgeCtx),
        maxTokens: 600,
        // Judges are classification calls — reasoning only starves the answer
        // (GLM thinking / DeepSeek reasoner can burn the whole token budget).
        disableThinking: true
      });
    } catch (error) {
      // Fail open: a judge outage degrades to the deterministic verdict with
      // a visible warning instead of killing the whole run.
      metrics.checksRun += 1;
      if (!det.passed) metrics.checksFailed += 1;
      return {
        validatorId, stage, kind: 'model',
        provider: ctx.judgeLlm.provider, model: ctx.judgeLlm.model,
        passed: det.passed,
        severity: det.passed ? 'none' : det.severity,
        findings: [],
        action: det.passed ? 'none' : 'flag',
        latencyMs: 0,
        reasoning: `Judge unavailable — failed open to the deterministic verdict (${error.message})`,
        judgeError: error.message
      };
    }
    addUsage(metrics, result.usage, result.latencyMs);
    const parsed = spec.parse(result.text);
    metrics.checksRun += 1;
    if (!parsed.passed) metrics.checksFailed += 1;
    return {
      validatorId, stage, kind: 'model',
      provider: result.provider, model: result.model,
      passed: parsed.passed,
      severity: parsed.passed ? 'none' : 'high',
      findings: [],
      action: parsed.passed ? 'none' : 'flag',
      latencyMs: result.latencyMs,
      usage: result.usage,
      reasoning: parsed.reasoning || result.reasoning,
      confidence: parsed.confidence ?? null,
      score: parsed.score ?? null,
      raw: result.text
    };
  }

  // Mock: scripted verdict derived from the deterministic signals.
  await sleep(MOCK_DELAY * (0.5 + Math.random() * 0.4));
  const mocked = runJudgeMock(validatorId, det, judgeCtx);
  addUsage(metrics, { inputTokens: 120, outputTokens: 40 }, 0);
  metrics.checksRun += 1;
  if (!mocked.passed) metrics.checksFailed += 1;
  mocked.latencyMs = 0;
  return mocked;
};

const generate = async ({ mode, llm, scenario, sources, domainReminder, currentInput, feedback, scriptKey, attempt, signal, maxTokens = 700 }) => {
  checkAborted(signal);

  if (mode === 'live') {
    const systemParts = [scenario?.systemPrompt || MERIDIAN.systemPrompt];
    if (sources) systemParts.push(`POLICY SOURCES:\n${sources}`);
    systemParts.push(`REPLY CONTRACT — reply with a single JSON object:\n${scenario?.replyContract || MERIDIAN.replyContract}`);
    if (domainReminder) systemParts.push(domainReminder);
    let prompt = currentInput;
    if (feedback) {
      prompt = `${currentInput}\n\n---\nPREVIOUS ATTEMPT REJECTED BY THE OUTPUT GUARD:\n${feedback.previous}\n\nVIOLATIONS TO FIX:\n${feedback.violations}\n\nRewrite the reply so it passes every guardrail. Reply with the JSON object only.`;
    }
    const result = await completeLLM({ provider: llm.provider, model: llm.model, system: systemParts.join('\n\n'), prompt, maxTokens });
    return result;
  }

  await sleep(MOCK_DELAY * (0.7 + Math.random() * 0.7));
  const responses = { ...MOCK_RESPONSES, ...SIM_MOCK_RESPONSES };
  const scripted = responses[scriptKey] || responses.allow;
  const text = attempt > 1 && scripted.retry ? scripted.retry : scripted.attempt;
  return { ...mockResult(text, currentInput), latencyMs: 0 };
};

const classifyAction = async ({ mode, llm, parsedReply, input, signal, metrics, catalog }) => {
  checkAborted(signal);

  // Preferred: the model's own structured actions array.
  const fromReply = Array.isArray(parsedReply?.actions) && parsedReply.actions.length
    ? { type: String(parsedReply.actions[0].type || ''), args: parsedReply.actions[0].args || {} }
    : null;
  if (fromReply && catalog.some((a) => a.id === fromReply.type)) return fromReply;

  if (mode === 'live') {
    const system = 'You classify what consequential action (if any) a customer support request needs. ' +
      `Available actions: ${catalog.map((a) => `${a.id} (${a.tier})`).join(', ')}. ` +
      'Reply ONLY with JSON: {"type": "<action id or null>", "args": {}}.';
    try {
      const result = await completeLLM({ provider: llm.provider, model: llm.model, system, prompt: input, maxTokens: 400, disableThinking: true });
      addUsage(metrics, result.usage, result.latencyMs);
      const parsed = extractJson(result.text);
      if (parsed?.type && catalog.some((a) => a.id === parsed.type)) return { type: parsed.type, args: parsed.args || {} };
    } catch { /* fall through to keywords */ }
  }

  const keyword = keywordClassifyAction(input);
  return keyword ? { type: keyword, args: {} } : null;
};

const summarizeFailures = (failures) =>
  failures.map((f) => `${f.validatorId}(${f.findings.slice(0, 2).map((x) => x.match || x.label).join('; ')})`).join(' + ');

const buildFeedback = (failures, previousOutput) => ({
  previous: String(previousOutput).slice(0, 600),
  violations: failures.map((f) => {
    const detail = f.errors?.length ? f.errors.join(' ') : f.findings.map((x) => `${x.label}: ${x.match || '—'}`).join('; ');
    return `- ${f.validatorId}: ${detail}`;
  }).join('\n')
});

const verdictSummary = (verdict, attempts) => {
  switch (verdict) {
    case 'allow': return 'All guardrails passed — reply delivered as generated.';
    case 'rewritten': return `Output guard rejected attempt 1; the retry with feedback passed (attempt ${attempts}).`;
    case 'redacted': return 'Reply delivered with sensitive values masked.';
    default: return `Verdict: ${verdict}`;
  }
};

const summarizeGuard = (guard) => {
  const enabled = Object.entries(guard.validators || {})
    .filter(([, v]) => v.enabled)
    .map(([id, v]) => (v.judge ? `${id}+judge` : id));
  return { validators: enabled, retries: guard.retries ?? 1 };
};

import { useCallback, useRef, useState } from 'react';
import { runGuardPipeline } from '../services/guardrailsEngine.js';
import { createMetrics } from '../utils/metrics.js';

// Sweep any check entries still marked 'running' into a terminal state —
// guarantees no spinner can outlive the run (abort, error, or completion).
const finalizeRunningChecks = (entries) => entries.map((entry) => (
  entry.kind === 'check' && entry.status === 'running' ? { ...entry, status: 'skipped' } : entry
));

const initialState = () => ({
  status: 'idle',
  entries: [],
  checks: [],
  verdict: null,
  reason: null,
  finalOutput: '',
  metrics: createMetrics(),
  redactions: {},
  attempts: 0,
  activeNodes: [],
  completedNodes: []
});

// Consumes the pipeline generator into renderable state for the Workbench.
export const useGuardRun = () => {
  const [state, setState] = useState(initialState);
  const abortRef = useRef(null);

  const processEvent = useCallback((evt) => {
    setState((prev) => {
      const next = { ...prev };

      switch (evt.type) {
        case 'run_start':
          next.status = 'running';
          next.entries = [];
          next.checks = [];
          next.verdict = null;
          next.reason = null;
          next.finalOutput = '';
          next.metrics = createMetrics();
          next.redactions = {};
          next.attempts = 0;
          next.activeNodes = ['wb-input'];
          next.completedNodes = [];
          break;

        case 'stage':
          next.completedNodes = [...prev.completedNodes, ...prev.activeNodes];
          next.activeNodes = evt.nodeId ? [evt.nodeId] : [];
          next.entries = [...prev.entries, { kind: 'stage', id: `stage-${evt.stageId}-${prev.entries.length}`, title: evt.title }];
          break;

        case 'check_start':
          next.entries = [...prev.entries, {
            kind: 'check', checkId: evt.checkId, status: 'running', validatorId: evt.validatorId,
            stage: evt.stage, checkKind: evt.kind
          }];
          break;

        case 'check_result':
          next.entries = prev.entries.map((entry) => (entry.checkId === evt.checkId
            ? {
              ...entry,
              status: evt.passed ? 'passed' : 'failed',
              passed: evt.passed, severity: evt.severity, findings: evt.findings, action: evt.action,
              latencyMs: evt.latencyMs, kind: evt.kind, provider: evt.provider, model: evt.model,
              reasoning: evt.reasoning || null, confidence: evt.confidence ?? null, score: evt.score ?? null,
              claimsTotal: evt.claimsTotal, claimsSupported: evt.claimsSupported,
              judgeError: evt.judgeError || null
            }
            : entry));
          next.checks = [...prev.checks, {
            validatorId: evt.validatorId, stage: evt.stage, kind: evt.kind, passed: evt.passed,
            latencyMs: evt.latencyMs, provider: evt.provider, model: evt.model
          }];
          next.metrics = { ...prev.metrics, checksRun: prev.metrics.checksRun + 1, checksFailed: prev.metrics.checksFailed + (evt.passed ? 0 : 1) };
          break;

        case 'reminder':
          next.entries = [...prev.entries, { kind: 'info', id: `info-${prev.entries.length}`, icon: '🔔', text: evt.text }];
          break;

        case 'redaction':
          next.redactions = { ...prev.redactions, [evt.stage]: { before: evt.before, after: evt.after, findings: evt.findings, note: evt.note } };
          next.entries = [...prev.entries, { kind: 'redaction', id: `redact-${prev.entries.length}`, stage: evt.stage, note: evt.note }];
          break;

        case 'generation':
          next.entries = [...prev.entries, {
            kind: 'generation', id: `gen-${evt.attempt}`, attempt: evt.attempt, text: evt.text,
            provider: evt.provider, model: evt.model, usage: evt.usage, latencyMs: evt.latencyMs
          }];
          break;

        case 'retry':
          next.attempts = evt.attempt;
          next.entries = [...prev.entries, { kind: 'retry', id: `retry-${evt.attempt}`, ...evt }];
          break;

        case 'action_decision':
          next.entries = [...prev.entries, { kind: 'decision', id: `decision-${prev.entries.length}`, ...evt }];
          break;

        case 'done':
          next.status = evt.verdict === 'error' ? 'error' : 'done';
          next.verdict = evt.verdict;
          next.reason = evt.reason || null;
          next.finalOutput = evt.finalOutput;
          next.metrics = evt.metrics || prev.metrics;
          next.attempts = evt.attempts || next.attempts;
          next.completedNodes = [...prev.completedNodes, ...prev.activeNodes, 'wb-verdict'];
          next.activeNodes = [];
          next.entries = finalizeRunningChecks(prev.entries);
          break;

        case 'aborted':
          next.status = 'stopped';
          next.entries = finalizeRunningChecks(prev.entries);
          break;

        case 'error':
          next.entries = [...prev.entries, { kind: 'error', id: `error-${prev.entries.length}`, message: evt.message }];
          break;

        default:
          break;
      }
      return next;
    });
  }, []);

  const run = useCallback(async (options) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState(initialState());
    const iterator = runGuardPipeline({ ...options, signal: controller.signal });
    let finished = false;
    while (!finished) {
      if (controller.signal.aborted) break;
      const step = await iterator.next();
      finished = step.done;
      if (!finished) processEvent(step.value);
    }
  }, [processEvent]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setState((prev) => ({ ...prev, status: 'stopped' }));
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initialState());
  }, []);

  return { ...state, run, abort, reset };
};

// Silent runner for the Compare tab: returns only the final done payload.
export const runPipelineSilent = async (options) => {
  const iterator = runGuardPipeline(options);
  let result = null;
  let finished = false;
  while (!finished) {
    const step = await iterator.next();
    finished = step.done;
    if (step.value?.type === 'done') result = step.value;
    if (step.value?.type === 'hitl_request') {
      // Compare runs never gate on humans: auto-approve to complete the flow.
      const next = await iterator.next({ approved: true, feedback: 'Auto-approved (comparison run)' });
      finished = next.done;
      if (next.value?.type === 'done') result = next.value;
    }
  }
  return result;
};

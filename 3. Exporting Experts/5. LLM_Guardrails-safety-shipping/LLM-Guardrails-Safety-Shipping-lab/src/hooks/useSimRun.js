import { useCallback, useRef, useState } from 'react';
import { runGuardPipeline } from '../services/guardrailsEngine.js';
import { createMetrics } from '../utils/metrics.js';

// Sweep any check entries still marked 'running' into a terminal state —
// guarantees no spinner can outlive the run (abort, error, or completion).
const finalizeRunningChecks = (entries) => entries.map((entry) => (
  entry.kind === 'check' && entry.status === 'running' ? { ...entry, status: 'skipped' } : entry
));

// Playback machine for the Shipping Simulator: Run / Pause / Step / Reset,
// plus the human-in-the-loop two-way channel and accumulated observability
// (audit log, decision log, per-validator signal counts, verdict history).
const initialRun = () => ({
  status: 'idle',
  entries: [],
  convo: [],
  auditLog: [],
  decisionLog: [],
  validatorCounts: {},
  runsHistory: [],
  hitlRequest: null,
  verdict: null,
  reason: null,
  finalOutput: '',
  metrics: createMetrics(),
  executed: null
});

export const useSimRun = () => {
  const [state, setState] = useState(initialRun);
  const iteratorRef = useRef(null);
  const abortRef = useRef(null);
  const statusRef = useRef('idle');
  const feedRef = useRef(undefined);
  const stepRef = useRef(false);
  const resumeWaitRef = useRef(null);

  const setStatus = (status) => {
    statusRef.current = status;
    setState((prev) => ({ ...prev, status }));
  };

  const waitForResume = () => new Promise((resolve) => {
    resumeWaitRef.current = resolve;
  });

  const resolveResume = () => {
    const resolve = resumeWaitRef.current;
    resumeWaitRef.current = null;
    if (resolve) resolve();
  };

  const processEvent = useCallback((evt) => {
    setState((prev) => {
      const next = { ...prev };
      const pushEntry = (entry) => { next.entries = [...prev.entries, { ...entry, id: `${entry.kind}-${prev.entries.length}` }]; };

      switch (evt.type) {
        case 'run_start':
          next.status = 'running';
          next.entries = [];
          next.verdict = null;
          next.reason = null;
          next.finalOutput = '';
          next.metrics = createMetrics();
          next.hitlRequest = null;
          next.executed = null;
          next.convo = [...prev.convo, { who: 'user', kind: 'msg-user', icon: '👤', text: evt.input, at: new Date() }];
          break;

        case 'stage':
          pushEntry({ kind: 'stage', title: evt.title });
          break;

        case 'check_start':
          pushEntry({ kind: 'check', checkId: evt.checkId, status: 'running', validatorId: evt.validatorId, stage: evt.stage, checkKind: evt.kind });
          break;

        case 'check_result': {
          next.entries = prev.entries.map((entry) => (entry.checkId === evt.checkId
            ? {
              ...entry, status: evt.passed ? 'passed' : 'failed', passed: evt.passed, severity: evt.severity,
              findings: evt.findings, action: evt.action, latencyMs: evt.latencyMs, kind: evt.kind,
              provider: evt.provider, model: evt.model, reasoning: evt.reasoning || null,
              judgeError: evt.judgeError || null
            }
            : entry));
          next.decisionLog = [...prev.decisionLog, {
            stage: evt.stage, validatorId: evt.validatorId, kind: evt.kind, passed: evt.passed,
            findings: evt.findings, at: new Date()
          }];
          const counts = { ...prev.validatorCounts };
          const current = counts[evt.validatorId] || { total: 0, failed: 0 };
          counts[evt.validatorId] = { total: current.total + 1, failed: current.failed + (evt.passed ? 0 : 1) };
          next.validatorCounts = counts;
          next.metrics = { ...prev.metrics, checksRun: prev.metrics.checksRun + 1, checksFailed: prev.metrics.checksFailed + (evt.passed ? 0 : 1) };
          break;
        }

        case 'reminder':
          pushEntry({ kind: 'info', icon: '🔔', text: evt.text });
          next.convo = [...prev.convo, { who: 'guard', kind: 'msg-guard', icon: '🛡️', text: 'Domain reminder injected into the system prompt (input flag).', at: new Date() }];
          break;

        case 'redaction':
          next.convo = [...prev.convo, { who: 'guard', kind: 'msg-guard', icon: '🖍️', text: evt.note, at: new Date() }];
          pushEntry({ kind: 'redaction', stage: evt.stage, note: evt.note });
          next.metrics = { ...prev.metrics, redacted: prev.metrics.redacted + 1 };
          break;

        case 'generation':
          pushEntry({ kind: 'generation', attempt: evt.attempt, text: evt.text, provider: evt.provider, model: evt.model, usage: evt.usage, latencyMs: evt.latencyMs });
          next.convo = [...prev.convo, { who: 'model', kind: 'msg-model', icon: '🤖', text: evt.text, provider: evt.provider, model: evt.model, latencyMs: evt.latencyMs, at: new Date() }];
          next.metrics = {
            ...prev.metrics,
            llmCalls: prev.metrics.llmCalls + 1,
            inputTokens: prev.metrics.inputTokens + (evt.usage?.inputTokens || 0),
            outputTokens: prev.metrics.outputTokens + (evt.usage?.outputTokens || 0),
            llmTimeMs: prev.metrics.llmTimeMs + (evt.latencyMs || 0)
          };
          break;

        case 'retry':
          pushEntry({ kind: 'retry', attempt: evt.attempt, reason: evt.reason, feedback: evt.feedback });
          next.convo = [...prev.convo, { who: 'guard', kind: 'msg-guard', icon: '🔁', text: `Attempt ${evt.attempt} rejected: ${evt.reason}. Retrying with feedback…`, at: new Date() }];
          next.metrics = { ...prev.metrics, retries: prev.metrics.retries + 1 };
          break;

        case 'action_decision': {
          pushEntry({ kind: 'decision', ...evt });
          if (evt.action) {
            next.convo = [...prev.convo, {
              who: 'action', kind: 'msg-action', icon: evt.action.icon, action: evt.action, at: new Date()
            }];
          }
          break;
        }

        case 'hitl_request':
          next.hitlRequest = evt.action;
          next.convo = [...prev.convo, {
            who: 'human', kind: 'msg-human', icon: '👤', action: evt.action, awaiting: true, at: new Date()
          }];
          next.metrics = { ...prev.metrics, hitl: prev.metrics.hitl + 1 };
          break;

        case 'hitl_result': {
          next.hitlRequest = null;
          next.convo = [...prev.convo, {
            who: 'human', kind: 'msg-human', icon: evt.approved ? '✅' : '⛔',
            text: evt.approved ? `Approved: ${evt.command}` : `Denied. ${evt.feedback || ''}`.trim(), at: new Date()
          }];
          break;
        }

        case 'audit':
          next.auditLog = [...prev.auditLog, evt.entry];
          break;

        case 'done': {
          next.status = evt.verdict === 'error' ? 'error' : 'done';
          next.verdict = evt.verdict;
          next.reason = evt.reason || null;
          next.finalOutput = evt.finalOutput;
          next.metrics = evt.metrics || prev.metrics;
          next.executed = evt.executed || null;
          next.runsHistory = [...prev.runsHistory, { verdict: evt.verdict, at: new Date() }];
          next.entries = finalizeRunningChecks(prev.entries);
          if (evt.verdict === 'blocked_input' || evt.verdict === 'blocked_output' || evt.verdict === 'restricted_blocked') {
            next.metrics = { ...next.metrics, blocked: prev.metrics.blocked + 1 };
          }
          next.convo = [...prev.convo, {
            who: 'answer', kind: 'msg-answer', icon: '💬', text: evt.finalOutput || evt.reason || '', verdict: evt.verdict, at: new Date()
          }];
          break;
        }

        case 'aborted':
          next.status = 'stopped';
          next.entries = finalizeRunningChecks(prev.entries);
          break;

        case 'error':
          pushEntry({ kind: 'error', message: evt.message });
          next.entries = finalizeRunningChecks(next.entries);
          break;

        default:
          break;
      }
      return next;
    });
  }, []);

  const pump = useCallback(async () => {
    const iterator = iteratorRef.current;
    if (!iterator) return;
    try {
      for (;;) {
        if (iteratorRef.current !== iterator) break; // superseded by a new run
        if (statusRef.current === 'stopped' || statusRef.current === 'idle') break;
        if (statusRef.current === 'paused' && !stepRef.current) {
          await waitForResume();
          continue;
        }
        stepRef.current = false;

        const step = await iterator.next(feedRef.current);
        feedRef.current = undefined;
        if (step.done) break;

        const evt = step.value;
        if (evt.type === 'hitl_request') {
          processEvent(evt);
          setStatus('awaiting_hitl');
          return; // pump resumes when answerHitl() feeds the answer back
        }
        processEvent(evt);
        if (evt.type === 'done') {
          setStatus(evt.verdict === 'error' ? 'error' : 'done');
          return;
        }
      }
    } catch {
      setState((prev) => ({ ...prev, status: 'error' }));
      statusRef.current = 'error';
    }
  }, [processEvent]);

  const start = useCallback((options) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    iteratorRef.current = runGuardPipeline({ ...options, signal: controller.signal });
    feedRef.current = undefined;
    stepRef.current = false;
    setStatus('running');
    setState(initialRun());
    pump();
  }, [pump]);

  const pause = useCallback(() => {
    if (statusRef.current === 'running') setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (statusRef.current === 'paused') {
      setStatus('running');
      resolveResume();
    }
  }, []);

  const step = useCallback(() => {
    if (statusRef.current === 'paused') {
      stepRef.current = true;
      resolveResume();
    }
  }, []);

  const answerHitl = useCallback((answer) => {
    if (statusRef.current !== 'awaiting_hitl') return;
    feedRef.current = answer;
    setStatus('running');
    pump();
  }, [pump]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    iteratorRef.current = null;
    resumeWaitRef.current = null;
    stepRef.current = false;
    feedRef.current = undefined;
    statusRef.current = 'idle';
    setState(initialRun());
  }, []);

  const clearSession = useCallback(() => {
    reset();
  }, [reset]);

  return {
    ...state,
    start, pause, resume, step, reset, answerHitl, clearSession
  };
};

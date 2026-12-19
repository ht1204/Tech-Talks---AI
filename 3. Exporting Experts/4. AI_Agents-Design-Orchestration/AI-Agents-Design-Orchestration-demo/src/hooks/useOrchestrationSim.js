/**
 * useOrchestrationSim Hook
 * Drives the orchestration engine generator with full playback control:
 * Run (auto), Step, Pause/Resume, Reset, and an interactive
 * human-in-the-loop gate whose answer is fed back into the generator.
 */

import { useCallback, useRef, useState } from 'react';
import { runOrchestration } from '../services/orchestrationEngine.js';
import { emptyMetrics, addUsage } from '../utils/metrics.js';
import { ORCHESTRATION_STEPS } from '../constants/orchestrationConstants.js';

export const useOrchestrationSim = () => {
  const [status, setStatus] = useState('idle');
  const [agents, setAgents] = useState([]);
  const [agentStates, setAgentStates] = useState({});
  const [phaseIdx, setPhaseIdx] = useState(-1);
  const [entries, setEntries] = useState([]);
  const [messages, setMessages] = useState([]);
  const [blackboard, setBlackboard] = useState(null);
  const [policyEvents, setPolicyEvents] = useState([]);
  const [guardrailEvents, setGuardrailEvents] = useState([]);
  const [metrics, setMetrics] = useState(emptyMetrics());
  const [finalOutput, setFinalOutput] = useState(null);
  const [runInfo, setRunInfo] = useState(null);
  const [pendingHitl, setPendingHitl] = useState(null);

  const iteratorRef = useRef(null);
  const signalRef = useRef(null);
  const autoRef = useRef(false);
  const statusRef = useRef('idle');
  const hitlAnswerRef = useRef(undefined);

  const setSyncStatus = (value) => {
    statusRef.current = value;
    setStatus(value);
  };

  const addEntry = (entry) => setEntries((prev) => [...prev, entry]);

  const reset = useCallback(() => {
    signalRef.current?.abort();
    iteratorRef.current?.return?.(undefined);
    iteratorRef.current = null;
    autoRef.current = false;
    hitlAnswerRef.current = undefined;
    setSyncStatus('idle');
    setAgents([]);
    setAgentStates({});
    setPhaseIdx(-1);
    setEntries([]);
    setMessages([]);
    setBlackboard(null);
    setPolicyEvents([]);
    setGuardrailEvents([]);
    setMetrics(emptyMetrics());
    setFinalOutput(null);
    setRunInfo(null);
    setPendingHitl(null);
  }, []);

  const processEvent = useCallback((event) => {
    switch (event.type) {
      case 'run_start':
        setRunInfo(event.config);
        setAgents(event.agents || []);
        setAgentStates(Object.fromEntries((event.agents || []).map((a) => [a.id, 'idle'])));
        setMetrics(emptyMetrics());
        break;

      case 'phase':
        setPhaseIdx(ORCHESTRATION_STEPS.findIndex((s) => s.id === event.phase));
        addEntry({ kind: 'phase', phase: event.phase, ts: Date.now() });
        break;

      case 'info':
        addEntry({ kind: 'info', text: event.text, ts: Date.now() });
        break;

      case 'step_start':
        addEntry({ kind: 'step', ts: Date.now(), ...event.step, status: 'running' });
        setAgentStates((prev) => ({ ...prev, [event.step.agentId]: 'active' }));
        break;

      case 'step_complete':
        setEntries((prev) => prev.map((e) => (e.kind === 'step' && e.key === event.step.key ? { ...e, ...event.step, status: 'done' } : e)));
        setAgentStates((prev) => ({ ...prev, [event.step.agentId]: 'done' }));
        setMetrics((prev) => {
          const next = { ...prev, llmCalls: prev.llmCalls + 1, steps: prev.steps + 1, latencyMs: prev.latencyMs + (event.step.latencyMs || 0) };
          addUsage(next, event.step.usage);
          return next;
        });
        break;

      case 'message':
        setMessages((prev) => [...prev.slice(-59), { ...event.message, ts: Date.now() }]);
        break;

      case 'blackboard':
        setBlackboard(event.blackboard);
        break;

      case 'policy':
        setPolicyEvents((prev) => [...prev, event.check]);
        break;

      case 'guardrail':
        setGuardrailEvents((prev) => [...prev, event.guardrail]);
        addEntry({ kind: 'guardrail', text: `${event.guardrail.name}: ${event.guardrail.detail}`, ts: Date.now() });
        break;

      case 'hitl_request':
        setPendingHitl(event.gate);
        setSyncStatus('awaiting_hitl');
        break;

      case 'done':
        setFinalOutput(event.output);
        if (event.metrics) {
          setMetrics((prev) => ({ ...prev, ...event.metrics, toolCalls: prev.toolCalls }));
        }
        setSyncStatus('done');
        setPendingHitl(null);
        break;

      case 'aborted':
        setSyncStatus('stopped');
        setPendingHitl(null);
        break;

      case 'error':
        addEntry({ kind: 'error', text: event.error, ts: Date.now() });
        setSyncStatus('error');
        setPendingHitl(null);
        break;

      default:
        break;
    }
  }, []);

  const advance = useCallback(async (inputValue) => {
    const iterator = iteratorRef.current;
    if (!iterator) return true;
    const result = await iterator.next(inputValue);
    if (result.done) return true;
    processEvent(result.value);
    return false;
  }, [processEvent]);

  const autoRun = useCallback(async () => {
    while (autoRef.current) {
      const finished = await advance(hitlAnswerRef.current);
      hitlAnswerRef.current = undefined;
      if (finished) {
        autoRef.current = false;
        if (statusRef.current === 'running') setSyncStatus('done');
        return;
      }
      if (statusRef.current === 'awaiting_hitl') {
        autoRef.current = false;
        return;
      }
    }
  }, [advance]);

  const start = useCallback((config, mode, llm) => {
    reset();
    const controller = new AbortController();
    signalRef.current = controller;
    iteratorRef.current = runOrchestration(config, { mode, llm, signal: controller.signal });
    setSyncStatus('running');
    autoRef.current = true;
    autoRun();
  }, [reset, autoRun]);

  const stepOnce = useCallback(() => {
    if (iteratorRef.current && !autoRef.current && statusRef.current !== 'awaiting_hitl') {
      advance(hitlAnswerRef.current);
      hitlAnswerRef.current = undefined;
    }
  }, [advance]);

  const pause = useCallback(() => {
    if (statusRef.current === 'running') {
      autoRef.current = false;
      setSyncStatus('paused');
    }
  }, []);

  const resume = useCallback(() => {
    if ((statusRef.current === 'paused' || statusRef.current === 'idle') && iteratorRef.current) {
      setSyncStatus('running');
      autoRef.current = true;
      autoRun();
    }
  }, [autoRun]);

  const answerHitl = useCallback((approved, feedback) => {
    if (statusRef.current !== 'awaiting_hitl') return;
    setPendingHitl(null);
    hitlAnswerRef.current = { approved, feedback };
    setSyncStatus('running');
    autoRef.current = true;
    autoRun();
  }, [autoRun]);

  return {
    status,
    agents,
    agentStates,
    phaseIdx,
    entries,
    messages,
    blackboard,
    policyEvents,
    guardrailEvents,
    metrics,
    finalOutput,
    runInfo,
    pendingHitl,
    start,
    stepOnce,
    pause,
    resume,
    reset,
    answerHitl
  };
};

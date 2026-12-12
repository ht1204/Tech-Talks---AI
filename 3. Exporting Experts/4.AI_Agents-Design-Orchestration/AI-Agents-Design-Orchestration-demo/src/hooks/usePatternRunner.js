/**
 * usePatternRunner Hook
 * Drives the pattern engine: consumes its async generator and maintains a
 * single ordered list of trace entries (steps, gates, tool calls, routes),
 * diagram node states, metrics and the final output.
 */

import { useCallback, useRef, useState } from 'react';
import { runPattern } from '../services/patternEngine.js';
import { emptyMetrics, addUsage } from '../utils/metrics.js';

const emptyNodeSets = () => ({ active: new Set(), completed: new Set() });

export const usePatternRunner = () => {
  const [status, setStatus] = useState('idle');
  const [entries, setEntries] = useState([]);
  const [nodeSets, setNodeSets] = useState(emptyNodeSets());
  const [metrics, setMetrics] = useState(emptyMetrics());
  const [finalOutput, setFinalOutput] = useState(null);
  const [runInfo, setRunInfo] = useState(null);
  const abortRef = useRef(null);

  const addEntry = (entry) => setEntries((prev) => [...prev, entry]);

  const processEvent = useCallback((event) => {
    switch (event.type) {
      case 'run_start':
        setRunInfo({ patternId: event.patternId, mode: event.mode, llm: event.llm });
        setMetrics(emptyMetrics());
        break;

      case 'info':
        addEntry({ kind: 'info', text: event.text, ts: Date.now() });
        break;

      case 'step_start':
        addEntry({ kind: 'step', ts: Date.now(), ...event.step, status: 'running' });
        setNodeSets((prev) => ({ ...prev, active: new Set([...prev.active, event.step.nodeId]) }));
        break;

      case 'step_complete':
        setEntries((prev) => prev.map((e) => (e.kind === 'step' && e.key === event.step.key ? { ...e, ...event.step, status: 'done' } : e)));
        setNodeSets((prev) => {
          const active = new Set(prev.active);
          active.delete(event.step.nodeId);
          return { active, completed: new Set([...prev.completed, event.step.nodeId]) };
        });
        setMetrics((prev) => {
          const next = { ...prev, llmCalls: prev.llmCalls + 1, steps: prev.steps + 1, latencyMs: prev.latencyMs + (event.step.latencyMs || 0) };
          addUsage(next, event.step.usage);
          return next;
        });
        break;

      case 'gate':
        addEntry({ kind: 'gate', gate: event.gate, ts: Date.now() });
        if (event.gate.nodeId) {
          setNodeSets((prev) => ({ ...prev, completed: new Set([...prev.completed, event.gate.nodeId]) }));
        }
        break;

      case 'route':
        addEntry({ kind: 'route', route: event.route, ts: Date.now() });
        break;

      case 'tool_call':
        addEntry({ kind: 'tool_call', call: event.call, ts: Date.now() });
        setNodeSets((prev) => ({ ...prev, active: new Set([...prev.active, event.call.nodeId]) }));
        setMetrics((prev) => ({ ...prev, toolCalls: prev.toolCalls + 1 }));
        break;

      case 'tool_result':
        addEntry({ kind: 'tool_result', result: event.result, ts: Date.now() });
        setNodeSets((prev) => {
          const active = new Set(prev.active);
          active.delete(event.result.nodeId);
          return { active, completed: new Set([...prev.completed, event.result.nodeId]) };
        });
        break;

      case 'iteration':
        addEntry({ kind: 'info', text: `🔁 ReAct iteration ${event.iteration}/${event.max}`, ts: Date.now() });
        break;

      case 'done':
        setFinalOutput(event.output);
        setNodeSets((prev) => ({ active: new Set(), completed: prev.completed }));
        setStatus('done');
        break;

      case 'aborted':
        setStatus('stopped');
        break;

      case 'error':
        addEntry({ kind: 'error', text: event.error, ts: Date.now() });
        setStatus('error');
        break;

      default:
        break;
    }
  }, []);

  const run = useCallback(async (patternId, input, mode, llm) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('running');
    setEntries([]);
    setNodeSets(emptyNodeSets());
    setMetrics(emptyMetrics());
    setFinalOutput(null);
    setRunInfo(null);

    try {
      const iterator = runPattern(patternId, { input, mode, llm, signal: controller.signal });
      let finished = false;
      while (!finished) {
        const result = await iterator.next();
        if (result.done) {
          finished = true;
        } else {
          processEvent(result.value);
        }
        if (controller.signal.aborted) finished = true;
      }
    } catch (error) {
      addEntry({ kind: 'error', text: error.message || 'Pattern run failed', ts: Date.now() });
      setStatus('error');
    }
  }, [processEvent]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus('idle');
    setEntries([]);
    setNodeSets(emptyNodeSets());
    setMetrics(emptyMetrics());
    setFinalOutput(null);
    setRunInfo(null);
  }, []);

  return {
    status,
    entries,
    activeNodeIds: nodeSets.active,
    completedNodeIds: nodeSets.completed,
    metrics,
    finalOutput,
    runInfo,
    run,
    cancel,
    reset
  };
};

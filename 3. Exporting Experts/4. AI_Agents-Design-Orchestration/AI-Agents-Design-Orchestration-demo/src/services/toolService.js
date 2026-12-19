/**
 * Tool Service
 * ReAct tool execution: local deterministic implementations for Mock mode
 * (no server needed) and remote execution through the proxy for Live mode.
 */

import { executeToolRemote } from './llmService.js';

const PRICING_PER_1M = {
  anthropic: { input: 3.0, output: 15.0, note: 'Claude Sonnet-class pricing' },
  openai: { input: 2.5, output: 10.0, note: 'GPT-4o-class pricing' },
  glm: { input: 0.6, output: 2.2, note: 'GLM flagship pricing' },
  deepseek: { input: 0.27, output: 1.1, note: 'DeepSeek V3 pricing' }
};

const ARCHITECTURE_DOCS = {
  'single-agent': 'Single Agent: one model with tools and instructions in a reasoning loop. Centralized control makes it easy to debug. Best for well-defined tasks.',
  'multi-agent': 'Multi-Agent: several specialized agents coordinate, negotiate or compete. Enables parallelism and robustness, at the cost of orchestration complexity.',
  'prompt-chaining': 'Prompt Chaining: decompose a task into a fixed sequence of prompts, each output feeding the next. Add programmatic gates between steps to catch errors early.',
  routing: 'Routing: classify the input first (intent, type, complexity), then dispatch to the best specialized handler. Saves tokens and latency on the wrong path.',
  parallelization: 'Parallelization: run independent steps simultaneously (sectioning) or run several approaches and vote (voting), then aggregate the results.',
  'orchestrator-worker': 'Orchestrator-Worker: a central orchestrator decomposes the goal dynamically, workers execute subtasks in parallel, and a synthesizer merges results.',
  reflection: 'Reflection: a generator produces a draft, a critic scores it against a rubric, and a refiner improves it. Self-correction loops boost reliability.',
  react: 'ReAct: interleave Thought -> Action -> Observation so every reasoning step is grounded in a real tool result. Auditable and hallucination-resistant.',
  orchestration: 'Orchestration: coordinate specialized agents through topologies (sequential, concurrent, handoff, group chat) and control structures (centralized, decentralized, federated) under guardrails.'
};

const safeCalculate = (expression) => {
  if (typeof expression !== 'string' || !/^[\d+\-*/().\s]+$/.test(expression)) {
    throw new Error('Expression contains unsupported characters');
  }
  const result = new Function(`"use strict"; return (${expression});`)();
  if (typeof result !== 'number' || !Number.isFinite(result)) {
    throw new Error('Expression did not evaluate to a finite number');
  }
  return Math.round(result * 1e6) / 1e6;
};

const localTools = {
  calculator: (args) => {
    const result = safeCalculate(args.expression);
    return `${args.expression} = ${result}`;
  },
  cost_estimator: (args) => {
    const provider = (args.provider || 'openai').toLowerCase();
    const pricing = PRICING_PER_1M[provider];
    if (!pricing) throw new Error(`unknown provider "${provider}"`);
    const inputTokens = Number(args.inputTokens) || 0;
    const outputTokens = Number(args.outputTokens) || 0;
    const inputCost = (inputTokens / 1_000_000) * pricing.input;
    const outputCost = (outputTokens / 1_000_000) * pricing.output;
    return [
      `Cost estimate (${pricing.note}):`,
      `  Input : ${inputTokens.toLocaleString()} tokens x $${pricing.input}/1M  = $${inputCost.toFixed(4)}`,
      `  Output: ${outputTokens.toLocaleString()} tokens x $${pricing.output}/1M = $${outputCost.toFixed(4)}`,
      `  Total : $${(inputCost + outputCost).toFixed(4)} USD`
    ].join('\n');
  },
  architecture_docs: (args) => {
    const topic = String(args.topic || '').toLowerCase().trim();
    const key = Object.keys(ARCHITECTURE_DOCS).find((k) => topic.includes(k) || k.replace(/-/g, ' ').includes(topic)) || topic;
    const doc = ARCHITECTURE_DOCS[key];
    if (!doc) throw new Error(`no docs for topic "${args.topic}"`);
    return doc;
  },
  get_time: (args) => {
    const zone = args.zone || 'UTC';
    const time = new Intl.DateTimeFormat('en-US', { timeZone: zone, dateStyle: 'full', timeStyle: 'long' }).format(new Date());
    return `Current time (${zone}): ${time}`;
  }
};

export const runTool = async (name, args, mode = 'mock') => {
  if (mode === 'live') {
    return executeToolRemote(name, args);
  }
  try {
    const handler = localTools[name];
    if (!handler) {
      return { tool: name, output: `Unknown tool: ${name}`, isError: true };
    }
    return { tool: name, output: handler(args || {}), isError: false };
  } catch (err) {
    return { tool: name, output: `Error: ${err.message}`, isError: true };
  }
};

export const REACT_TOOL_CATALOG = [
  { name: 'calculator', description: 'Evaluate an arithmetic expression', args: 'expression: "3 * (4 + 2)"' },
  { name: 'cost_estimator', description: 'Estimate LLM call cost by provider + tokens', args: 'provider, inputTokens, outputTokens' },
  { name: 'architecture_docs', description: 'Look up agent architecture docs', args: 'topic: "react" | "routing" | ...' },
  { name: 'get_time', description: 'Current time in an IANA timezone', args: 'zone: "Asia/Tokyo"' }
];

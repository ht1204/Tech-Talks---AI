/**
 * ReAct Pattern Tools
 * Deterministic backend tools the ReAct agent can call during live runs.
 * Each tool returns { tool, output, isError }.
 */

const PRICING_PER_1M = {
  anthropic: { input: 3.0, output: 15.0, currency: 'USD', note: 'Claude Sonnet-class pricing' },
  openai: { input: 2.5, output: 10.0, currency: 'USD', note: 'GPT-4o-class pricing' },
  glm: { input: 0.6, output: 2.2, currency: 'USD', note: 'GLM flagship pricing' },
  deepseek: { input: 0.27, output: 1.1, currency: 'USD', note: 'DeepSeek V3 pricing' }
};

const LATENCY_TIERS = {
  anthropic: { p50: 1400, p95: 4200, note: 'Claude Sonnet-class, ~1.4s median first token' },
  openai: { p50: 900, p95: 3000, note: 'GPT-4o-class, sub-second median' },
  glm: { p50: 800, p95: 2600, note: 'GLM-4.x, fast endpoint' },
  deepseek: { p50: 1200, p95: 5000, note: 'DeepSeek V3, longer tail at peak hours' }
};

const ARCHITECTURE_DOCS = {
  'single-agent': 'Single Agent: one model with tools and instructions in a reasoning loop. Centralized control makes it easy to debug. Best for well-defined tasks.',
  'multi-agent': 'Multi-Agent: several specialized agents coordinate, negotiate or compete. Enables parallelism and robustness, at the cost of orchestration complexity.',
  'prompt-chaining': 'Prompt Chaining: decompose a task into a fixed sequence of prompts, where each output feeds the next. Add programmatic gates between steps to catch errors early.',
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

const handleToolCall = (name, args = {}) => {
  switch (name) {
    case 'calculator': {
      try {
        const result = safeCalculate(args.expression);
        return { tool: name, output: `${args.expression} = ${result}`, isError: false };
      } catch (err) {
        return { tool: name, output: `Error: ${err.message}`, isError: true };
      }
    }

    case 'cost_estimator': {
      const provider = (args.provider || 'openai').toLowerCase();
      const pricing = PRICING_PER_1M[provider];
      if (!pricing) {
        return { tool: name, output: `Error: unknown provider "${provider}". Use one of ${Object.keys(PRICING_PER_1M).join(', ')}`, isError: true };
      }
      const inputTokens = Number(args.inputTokens) || 0;
      const outputTokens = Number(args.outputTokens) || 0;
      const inputCost = (inputTokens / 1_000_000) * pricing.input;
      const outputCost = (outputTokens / 1_000_000) * pricing.output;
      return {
        tool: name,
        output: [
          `Cost estimate (${pricing.note}):`,
          `  Input : ${inputTokens.toLocaleString()} tokens x $${pricing.input}/1M  = $${inputCost.toFixed(4)}`,
          `  Output: ${outputTokens.toLocaleString()} tokens x $${pricing.output}/1M = $${outputCost.toFixed(4)}`,
          `  Total : $${(inputCost + outputCost).toFixed(4)} ${pricing.currency}`
        ].join('\n'),
        isError: false
      };
    }

    case 'latency_benchmark': {
      const provider = (args.provider || 'openai').toLowerCase();
      const tier = LATENCY_TIERS[provider];
      if (!tier) {
        return { tool: name, output: `Error: unknown provider "${provider}". Use one of ${Object.keys(LATENCY_TIERS).join(', ')}`, isError: true };
      }
      const p50 = tier.p50 + Math.round(Math.random() * 200);
      return {
        tool: name,
        output: [
          `Simulated latency benchmark for ${provider}:`,
          `  p50 ~ ${p50} ms   p95 ~ ${tier.p95} ms`,
          `  ${tier.note}`
        ].join('\n'),
        isError: false
      };
    }

    case 'architecture_docs': {
      const topic = String(args.topic || '').toLowerCase().trim();
      const key = Object.keys(ARCHITECTURE_DOCS).find((k) => topic.includes(k) || k.replace(/-/g, ' ').includes(topic)) || topic;
      const doc = ARCHITECTURE_DOCS[key];
      if (!doc) {
        return { tool: name, output: `Error: no docs for topic "${args.topic}". Topics: ${Object.keys(ARCHITECTURE_DOCS).join(', ')}`, isError: true };
      }
      return { tool: name, output: doc, isError: false };
    }

    case 'get_time': {
      const zone = args.zone || 'UTC';
      try {
        const time = new Intl.DateTimeFormat('en-US', { timeZone: zone, dateStyle: 'full', timeStyle: 'long' }).format(new Date());
        return { tool: name, output: `Current time (${zone}): ${time}`, isError: false };
      } catch {
        return { tool: name, output: `Error: invalid timezone "${zone}"`, isError: true };
      }
    }

    default:
      return { tool: name, output: `Unknown tool: ${name}`, isError: true };
  }
};

export const REACT_TOOLS = [
  { name: 'calculator', description: 'Evaluate a arithmetic expression, e.g. "3 * (4 + 2)"', args: { expression: 'string' } },
  { name: 'cost_estimator', description: 'Estimate LLM call cost by provider and token counts', args: { provider: 'anthropic|openai|glm|deepseek', inputTokens: 'number', outputTokens: 'number' } },
  { name: 'latency_benchmark', description: 'Simulated p50/p95 latency per provider', args: { provider: 'anthropic|openai|glm|deepseek' } },
  { name: 'architecture_docs', description: 'Look up agent architecture documentation by topic', args: { topic: 'react | routing | orchestration | ...' } },
  { name: 'get_time', description: 'Current time in an IANA timezone', args: { zone: 'string' } }
];

export { handleToolCall };

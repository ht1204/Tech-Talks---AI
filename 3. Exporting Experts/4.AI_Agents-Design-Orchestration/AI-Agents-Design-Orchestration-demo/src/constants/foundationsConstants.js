/**
 * Foundations Constants
 * Educational content for Tab 1: agent design foundations,
 * the augmented-LLM -> workflow -> agent spectrum, and model selection.
 */

export const AGENT_PILLARS = [
  {
    icon: '🧠',
    title: 'Model',
    subtitle: 'The reasoning engine',
    text: 'The LLM powering the agent\u2019s reasoning and decision-making. Match the model to the task: simple steps (routing, classification) run great on small, fast models; complex steps (planning, decomposition) need the flagships.',
    example: 'model: "claude-sonnet-5-5" | "gpt-4o" | "glm-5.4" | "deepseek-chat"'
  },
  {
    icon: '🛠️',
    title: 'Tools',
    subtitle: 'The hands',
    text: 'External functions or APIs the agent can call to take action: search, code interpreters, databases, other systems. Each tool needs a standardized, well-documented definition so many agents can reuse it.',
    example: 'tools: [calculator, search_docs, run_tests, call_api]'
  },
  {
    icon: '📋',
    title: 'Instructions',
    subtitle: 'The guardrails',
    text: 'Explicit guidelines defining how the agent behaves. Break tasks into small clear steps, define the exact action at every step, and capture edge cases with conditional logic. Good instructions reduce ambiguity.',
    example: 'instructions: "1. Read the task 2. Plan 3. Execute 4. Verify"'
  }
];

export const AUTONOMY_SPECTRUM = [
  {
    icon: '⚡',
    name: 'Augmented LLM',
    tagline: 'One call, retrieval, tools',
    text: 'A single LLM call enhanced with retrieval (RAG), extra context and maybe one tool call. If one augmented call solves your problem, stop here: cheapest, fastest, most deterministic.',
    when: 'Summaries, Q&A over docs, classification, extraction.'
  },
  {
    icon: '🔗',
    name: 'Workflow',
    tagline: 'Predefined steps, coded control flow',
    text: 'You enumerate the steps in advance and code the orchestration: chaining, routing, parallelization. The LLM powers steps; your code owns the flow. Predictable, auditable, cheaper.',
    when: 'Known, repeatable pipelines: content moderation, report generation, translation + review.'
  },
  {
    icon: '🤖',
    name: 'Agent',
    tagline: 'The model owns the loop',
    text: 'The LLM decides dynamically what to do next in a loop (plan -> act -> observe) until the goal is met. Maximum flexibility, but you pay in latency, tokens and determinism.',
    when: 'Open-ended problems where the path cannot be enumerated up front.'
  }
];

export const WHEN_TO_BUILD = [
  {
    icon: '🧩',
    title: 'Complex decision-making',
    text: 'Workflows involving nuanced judgment, exceptions, or context-sensitive decisions - e.g. refund approval in customer service.'
  },
  {
    icon: '🕸️',
    title: 'Difficult-to-maintain rules',
    text: 'Systems that became unwieldy due to extensive, intricate rulesets where every update is risky - e.g. vendor security reviews.'
  },
  {
    icon: '📄',
    title: 'Heavy unstructured data',
    text: 'Interpreting natural language, extracting meaning from documents, or conversational interaction - e.g. processing a home insurance claim.'
  }
];

export const WHEN_NOT_TO_BUILD = [
  'If one augmented LLM call with retrieval and good examples solves it - do that.',
  'If you can enumerate the steps in advance - build a workflow, not an agent.',
  'Agents trade latency, token cost, and determinism for flexibility - budget for all three.',
  'Reach for a full agent only when the path is unknowable up front and the task is worth the overhead.'
];

export const AUTONOMY_QUOTE = {
  text: 'Autonomy is a cost, not a trophy - pay it only when the task genuinely needs it.',
  author: 'Agent design heuristic'
};

export const MODEL_OPTIMIZATION = [
  {
    icon: '📊',
    step: '1. Evaluate',
    title: 'Establish the baseline',
    text: 'Prototype with the most capable model first. Measure accuracy on your real tasks before optimizing anything.'
  },
  {
    icon: '🎯',
    step: '2. Target',
    title: 'Meet accuracy goals',
    text: 'Confirm the best available models actually reach the quality bar. If they can\u2019t, no amount of optimization will save the product.'
  },
  {
    icon: '⚙️',
    step: '3. Optimize',
    title: 'Reduce cost & latency',
    text: 'Swap in smaller models where results stay acceptable: routing on mini models, planning on flagships. Re-measure after every swap.'
  }
];

export const MODEL_MATCHING = [
  {
    task: 'Routing / classification',
    icon: '🚦',
    suggestion: 'Small & fast: gpt-4o-mini, glm-4.5-flash, claude-haiku-4.5',
    reason: 'High volume, simple decisions - cost dominates.'
  },
  {
    task: 'Planning / decomposition',
    icon: '🧭',
    suggestion: 'Flagships: claude-sonnet-5.5, gpt-4.1, glm-5.4',
    reason: 'Quality of the plan determines every downstream step.'
  },
  {
    task: 'Deep reasoning / review',
    icon: '🔬',
    suggestion: 'Reasoners: o3-mini, deepseek-reasoner',
    reason: 'Visible chain-of-thought helps audits and hard problems.'
  },
  {
    task: 'Bulk parallel workers',
    icon: '⚡',
    suggestion: 'Cheap parallel: glm-4.5-air, deepseek-chat, gpt-4.1-mini',
    reason: 'Fan-out multiplies cost per call - unit price matters most.'
  }
];

export const SANDBOX_PROMPTS = [
  'Explain the difference between a workflow and an agent in one paragraph.',
  'I need to triage support tickets by urgency. Which agent design pattern fits and why?',
  'Reply with exactly: READY',
  'Give three concrete guardrails every multi-agent system should have.'
];

export const FOUNDATIONS_HEADER = {
  title: '🧭 Agent Design Foundations',
  subtitle: 'Model + Tools + Instructions, the autonomy spectrum, and choosing the right LLM for each job.'
};

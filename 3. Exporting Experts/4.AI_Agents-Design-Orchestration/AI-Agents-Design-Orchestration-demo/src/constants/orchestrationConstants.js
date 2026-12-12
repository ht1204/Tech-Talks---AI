/**
 * Orchestration Constants
 * Educational content and configuration data for the orchestration simulator:
 * the 7-step process, topologies, control structures, guardrails, roster and scenarios.
 */

export const ORCHESTRATION_HEADER = {
  title: '🎼 AI Agents Orchestration',
  subtitle: 'Apply the design patterns: coordinate specialized agents through topologies, control structures and guardrails.'
};

export const ORCHESTRATION_STEPS = [
  { id: 'plan', icon: '🧭', label: 'Plan', text: 'Assess the goal and produce a plan: what must happen, in what order.' },
  { id: 'select', icon: '🎯', label: 'Select', text: 'Choose the specialized agents best suited for each part of the work.' },
  { id: 'implement', icon: '🏗️', label: 'Implement', text: 'Set up the orchestration framework: context, guardrails, budgets.' },
  { id: 'assign', icon: '📋', label: 'Assign', text: 'Delegate tasks to specific agents with clear inputs and outputs.' },
  { id: 'execute', icon: '▶️', label: 'Execute', text: 'Coordinate the workflow - sequential, concurrent, handoff or group chat.' },
  { id: 'share', icon: '🔄', label: 'Share', text: 'Manage data flow and context: every result lands on the shared blackboard.' },
  { id: 'optimize', icon: '📈', label: 'Optimize', text: 'Synthesize the final output and capture lessons to improve the next run.' }
];

export const TOPOLOGIES = [
  {
    id: 'sequential',
    icon: '⛓️',
    name: 'Sequential',
    text: 'Agents run in strict order: code review -> security scan -> compliance. Safest and simplest, but total time is the sum of every step.',
    latency: 'High', safety: 'Highest'
  },
  {
    id: 'concurrent',
    icon: '⚡',
    name: 'Concurrent',
    text: 'Multiple agents run at the same time on independent tasks. Prioritizes speed, but introduces debugging complexity and risk of conflicting outputs.',
    latency: 'Low', safety: 'Medium'
  },
  {
    id: 'handoff',
    icon: '🏃',
    name: 'Handoff',
    text: 'Control passes from one agent to the next like a baton - with approval gates where a human signs off. Great for release automation; fragile if a handoff fails.',
    latency: 'Medium', safety: 'High'
  },
  {
    id: 'groupchat',
    icon: '💬',
    name: 'Group Chat',
    text: 'Specialized agents interact in a shared context, mediated by an orchestrator. Best for collaborative reasoning without a single correct answer - e.g. incident response.',
    latency: 'Medium', safety: 'Medium'
  }
];

export const CONTROL_STRUCTURES = [
  {
    id: 'centralized',
    icon: '👑',
    name: 'Centralized',
    text: 'A single orchestrator agent is the brain: it receives requests, decomposes, assigns, collects and decides. Auditable and policy-friendly - but it is a single point of failure.',
    production: 'The default for production today.'
  },
  {
    id: 'decentralized',
    icon: '🕸️',
    name: 'Decentralized',
    text: 'No central boss: agents communicate peer-to-peer and vote or reach consensus. Flexible, but nearly impossible to audit or cap costs - it does not run in production today.',
    production: 'Not production-ready.'
  },
  {
    id: 'federated',
    icon: '🛡️',
    name: 'Federated',
    text: 'Agents keep local autonomy but operate under a shared federation layer: a policy engine and common data layer every agent must adhere to.',
    production: 'The emerging enterprise pattern.'
  }
];

export const FAILURE_MODES = [
  { failure: 'Infinite agent loops', guard: 'Step budget: hard cap on total steps per run', icon: '🌀' },
  { failure: 'Runaway token cost', guard: 'Token budget guardrail with hard stop', icon: '💸' },
  { failure: 'Conflicting outputs', guard: 'Quorum voting or orchestrator synthesis', icon: '⚔️' },
  { failure: 'Context rot (blackboard bloat)', guard: 'Summarize the shared context between rounds', icon: '🧠' },
  { failure: 'Hallucinated tool arguments', guard: 'Schema validation before execution', icon: '👻' },
  { failure: 'Fragile handoffs', guard: 'Retry + human-in-the-loop approval gate', icon: '🏃' },
  { failure: 'Policy violations', guard: 'Federated policy engine checks between steps', icon: '🚨' }
];

export const AGENT_ROSTER = [
  {
    id: 'orchestrator',
    icon: '🎼',
    name: 'Orchestrator',
    role: 'Plans, assigns, synthesizes',
    instructions: 'You are the Orchestrator. Decompose the goal into a numbered task list, one task per specialist. Track results and synthesize a final answer that references every contribution.',
    livePrompt: 'You coordinate an AI engineering team. Be decisive and concrete.'
  },
  {
    id: 'architect',
    icon: '🏗️',
    name: 'Solution Architect',
    role: 'Designs systems and interfaces',
    instructions: 'You are the Solution Architect. Propose concrete architecture: components, data flow, interfaces and trade-offs. Be explicit about risks.',
    livePrompt: 'Propose a concrete architecture with components and trade-offs.'
  },
  {
    id: 'coder',
    icon: '💻',
    name: 'Implementation Engineer',
    role: 'Writes the code',
    instructions: 'You are the Implementation Engineer. Produce focused, reviewable code or change plans. Flag anything ambiguous instead of guessing.',
    livePrompt: 'Produce a focused implementation plan or code sketch.'
  },
  {
    id: 'security',
    icon: '🛡️',
    name: 'Security Reviewer',
    role: 'Threats and vulnerabilities',
    instructions: 'You are the Security Reviewer. Identify threats, vulnerabilities and missing controls with severity ratings. Approve only what is safe to ship.',
    livePrompt: 'List security findings with severity and concrete fixes.'
  },
  {
    id: 'qa',
    icon: '🧪',
    name: 'QA Engineer',
    role: 'Tests and acceptance',
    instructions: 'You are the QA Engineer. Define the acceptance criteria and the test plan that proves the work. Call out anything untestable.',
    livePrompt: 'Define acceptance criteria and a concrete test plan.'
  },
  {
    id: 'sre',
    icon: '🚨',
    name: 'Incident Responder',
    role: 'Mitigates live incidents',
    instructions: 'You are the Incident Responder. Assess impact, propose immediate mitigation and next diagnostic steps. Prioritize restoring service over root cause.',
    livePrompt: 'Assess impact and propose immediate mitigation steps.'
  },
  {
    id: 'docs',
    icon: '📝',
    name: 'Comms Writer',
    role: 'Status and changelogs',
    instructions: 'You are the Comms Writer. Turn technical outcomes into clear, calm updates for stakeholders: what happened, what we did, what happens next.',
    livePrompt: 'Write a clear stakeholder update about the outcome.'
  }
];

export const SCENARIOS = [
  {
    id: 'pr-release',
    icon: '🚀',
    name: 'PR Release Pipeline',
    task: 'Ship release 2.4 of the payments service: review the changes, run a security scan, verify quality and prepare the changelog for stakeholders.',
    agents: ['orchestrator', 'coder', 'security', 'qa', 'docs']
  },
  {
    id: 'incident',
    icon: '🚨',
    name: 'P1 Incident War Room',
    task: 'P1 incident: the checkout API p99 latency spiked to 4s after the last deploy. Assess impact, mitigate now, and communicate to stakeholders.',
    agents: ['orchestrator', 'sre', 'architect', 'coder', 'docs']
  },
  {
    id: 'feature-review',
    icon: '🧭',
    name: 'AI Feature Architecture Review',
    task: 'Evaluate adding an AI summarizer to the reporting service: propose the architecture, check the security posture, and define how we will test it.',
    agents: ['orchestrator', 'architect', 'security', 'qa']
  },
  {
    id: 'custom',
    icon: '✏️',
    name: 'Custom Task',
    task: '',
    agents: ['orchestrator', 'architect', 'coder', 'security', 'qa', 'sre', 'docs']
  }
];

export const GUARDRAIL_DEFAULTS = {
  maxSteps: 24,
  tokenBudget: 60000,
  policyCheck: true,
  hitl: true
};

export const getAgent = (id) => AGENT_ROSTER.find((a) => a.id === id);

export const getScenario = (id) => SCENARIOS.find((s) => s.id === id);

export const getTopology = (id) => TOPOLOGIES.find((t) => t.id === id);

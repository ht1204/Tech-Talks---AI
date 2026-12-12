/**
 * Patterns Constants
 * Educational content, SVG diagram specs, lab presets and comparison data
 * for the 8 agent design patterns demonstrated in this app.
 */

export const PATTERNS = [
  {
    id: 'single',
    icon: '🤖',
    name: 'Single Agent',
    tagline: 'One model, one toolset, one loop',
    concept: {
      what: 'A single agent is one LLM with tools and instructions, running a plan-act-observe loop until the task is done. Reasoning and control stay centralized in one place.',
      why: 'Centralized reasoning simplifies design, debugging and evaluation. There is one prompt to tune, one context window to manage, and one place where things go wrong.',
      when: 'Best suited for well-defined tasks with limited interaction dynamics: coding assistants, document processing, standalone optimization, personal assistants.',
      how: 'Pick a model matched to the task, give it a tight toolset, and write instructions that decompose the routine into small explicit steps with edge cases covered.'
    },
    strengths: ['Simplest to build, debug and evaluate', 'One context window - full task awareness', 'Lowest orchestration overhead and cost'],
    tradeoffs: ['Limited adaptability in highly dynamic environments', 'One context can overflow on very long tasks', 'No parallelism - everything is sequential'],
    useCases: ['A coding agent with file tools', 'A document-processing assistant', 'An operations agent for one system'],
    blueprint: `agent = Agent(
  model    = "claude-sonnet-5-5",   # match model to task
  tools    = [read_file, write_file, run_tests],
  instructions = '''
    1. Read the task and restate the goal.
    2. Plan 2-4 concrete steps.
    3. Execute one step per tool call.
    4. Verify the result before answering.
  '''
)

result = agent.run(task)              # plan -> act -> observe loop`,
    presets: [
      'Build a small function that validates emails and explain your design choices.',
      'Summarize this incident report and list the top 3 action items.'
    ],
    diagram: {
      width: 660, height: 300,
      nodes: [
        { id: 'input', type: 'io', x: 20, y: 127, w: 100, label: 'User Task' },
        { id: 'agent', type: 'agent', x: 250, y: 55, w: 160, label: 'Agent', sub: 'Model + Instructions' },
        { id: 'tools', type: 'tools', x: 250, y: 200, w: 160, label: 'Tools', sub: 'APIs, search, code' },
        { id: 'output', type: 'io', x: 510, y: 127, w: 110, label: 'Final Answer' }
      ],
      edges: [
        { from: 'input', to: 'agent' },
        { from: 'agent', to: 'tools', dashed: true, label: 'act', curve: 0.22 },
        { from: 'tools', to: 'agent', dashed: true, label: 'observe', curve: -0.22 },
        { from: 'agent', to: 'output', label: 'done' }
      ]
    }
  },
  {
    id: 'multi',
    icon: '👥',
    name: 'Multi-Agent Pattern',
    tagline: 'Specialized agents that coordinate',
    concept: {
      what: 'Several specialized agents - each with its own role, tools and instructions - coordinate, negotiate or compete to solve a problem together.',
      why: 'Decentralized decision-making scales to complex systems and introduces parallelism: agents work simultaneously and solve problems faster. Distinct roles keep each prompt focused.',
      when: 'Effective for complex systems requiring scalability, robustness or modeling of strategic interactions: traffic systems, markets, swarm robotics, large software builds.',
      how: 'Define one agent per specialty (coder, reviewer, ops), give each a narrow toolset, and define the coordination contract: who talks to whom, and how conflicts are resolved.'
    },
    strengths: ['Parallelism - agents work simultaneously', 'Robustness through redundancy and voting', 'Each prompt stays small and focused'],
    tradeoffs: ['Coordination overhead and debugging complexity', 'Risk of conflicting outputs needing consensus', 'Higher total token cost'],
    useCases: ['Coder + reviewer + tester pipelines', 'Red-team / blue-team evaluation', 'Simulated market or negotiation'],
    blueprint: `agents = {
  coder    = Agent(model="gpt-4o",   tools=[fs],     role="implementer"),
  analyst  = Agent(model="glm-5.4",  tools=[search], role="researcher"),
  ops      = Agent(model="deepseek-chat", tools=[deploy], role="operator"),
}

plan   = planner.decompose(task)
results = parallel(agent.run(sub) for agent, sub in assign(plan, agents))
final  = consensus(results)          # merge, vote or negotiate`,
    presets: [
      'Our checkout conversion dropped 12% after release 2.3. Split the investigation across specialists.',
      'Design a content moderation feature with three cooperating agents.'
    ],
    diagram: {
      width: 680, height: 360,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 157, w: 90, label: 'Task' },
        { id: 'planner', type: 'agent', x: 150, y: 157, w: 130, label: 'Planner' },
        { id: 'a1', type: 'agent', x: 350, y: 30, w: 150, label: 'Coder Agent' },
        { id: 'a2', type: 'agent', x: 350, y: 157, w: 150, label: 'Analyst Agent' },
        { id: 'a3', type: 'agent', x: 350, y: 284, w: 150, label: 'Ops Agent' },
        { id: 'consensus', type: 'join', x: 555, y: 157, w: 110, label: 'Consensus' }
      ],
      edges: [
        { from: 'input', to: 'planner' },
        { from: 'planner', to: 'a1', label: 'subtask' },
        { from: 'planner', to: 'a2' },
        { from: 'planner', to: 'a3' },
        { from: 'a1', to: 'consensus' },
        { from: 'a2', to: 'consensus' },
        { from: 'a3', to: 'consensus' }
      ]
    }
  },
  {
    id: 'chaining',
    icon: '🔗',
    name: 'Prompt Chaining',
    tagline: 'Sequential steps, each feeding the next',
    concept: {
      what: 'A complex task is broken into a fixed sequence of smaller prompts, where the output of one prompt becomes the input of the next - with programmatic gates between steps.',
      why: 'Improves accuracy by handling one reasoning step at a time, and increases transparency: you can inspect, test and cache every intermediate result. Gates catch errors early before they cascade.',
      when: 'Multi-step tasks with a known order: analysis -> planning -> generation, extract -> transform -> load, draft -> review -> polish.',
      how: 'Split the task into 2-4 steps where each has a single clear job. After every step, run a cheap programmatic check (required fields, length, keywords) and retry or halt on failure.'
    },
    strengths: ['One reasoning step at a time - higher accuracy', 'Inspectable and testable intermediate outputs', 'Gates stop bad output early'],
    tradeoffs: ['Total latency is the sum of all steps', 'A weak early step poisons later steps', 'The order must be known in advance'],
    useCases: ['Requirements -> architecture -> code', 'Article -> outline -> draft -> polish', 'Ticket -> triage -> response'],
    blueprint: `steps = [
  Step("Extract",  prompt=EXTRACT_PROMPT,  gate=has_required_fields),
  Step("Design",   prompt=DESIGN_PROMPT,   gate=mentions_components),
  Step("Generate", prompt=GENERATE_PROMPT, gate=contains_code_block),
]

state = task
for step in steps:
    state = llm(step.prompt, context=state)
    if not step.gate(state):        # programmatic check
        state = retry_with_feedback(step, state)
output = state`,
    presets: [
      'Turn this rough idea into a component design, then generate the React code: a collapsible FAQ accordion.',
      'Analyze this customer email, classify the issue, then draft a reply.'
    ],
    diagram: {
      width: 710, height: 180,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 67, w: 85, label: 'Task' },
        { id: 's1', type: 'llm', x: 125, y: 67, w: 100, label: 'Step 1', sub: 'Extract' },
        { id: 'gate1', type: 'gate', x: 255, y: 67, w: 80, label: 'Gate' },
        { id: 's2', type: 'llm', x: 365, y: 67, w: 100, label: 'Step 2', sub: 'Design' },
        { id: 'gate2', type: 'gate', x: 495, y: 67, w: 80, label: 'Gate' },
        { id: 's3', type: 'llm', x: 605, y: 67, w: 100, label: 'Step 3', sub: 'Generate' }
      ],
      edges: [
        { from: 'input', to: 's1' },
        { from: 's1', to: 'gate1', label: 'check' },
        { from: 'gate1', to: 's2', label: 'pass' },
        { from: 's2', to: 'gate2', label: 'check' },
        { from: 'gate2', to: 's3', label: 'pass' }
      ]
    }
  },
  {
    id: 'routing',
    icon: '🚦',
    name: 'Routing Pattern',
    tagline: 'Classify first, then dispatch',
    concept: {
      what: 'The input is analyzed first and then directed to the most appropriate specialized prompt, tool or agent - instead of one fixed path handling everything.',
      why: 'Selecting the best handler based on intent, type or complexity improves efficiency: you avoid running unnecessary steps, and each handler prompt stays small, focused and cheap to tune.',
      when: 'Common in customer support bots, agent systems and any workflow where inputs clearly fall into a few known categories with different handling.',
      how: 'Run a cheap, fast classifier first (a small model returning strict JSON with a route label and confidence). Then dispatch to the handler for that route. Always define a default route for the unexpected.'
    },
    strengths: ['Each handler is small, focused and cheap', 'Skips unnecessary steps and tools', 'Easy to add a new route later'],
    tradeoffs: ['A misclassification picks the wrong path', 'Needs a maintained route taxonomy', 'Adds one extra call of latency'],
    useCases: ['Support ticket triage', 'Code / analysis / ops dispatch', 'Model tiering: easy vs hard questions'],
    blueprint: `router = Agent(model="glm-4.5-flash", output="json")
routes = {
  "code":      Agent(model="gpt-4o",        prompt=CODE_HANDLER),
  "analysis":  Agent(model="deepseek-chat", prompt=ANALYSIS_HANDLER),
  "ops":       Agent(model="claude-haiku-4-5-20251001", prompt=OPS_HANDLER),
}

label = router.classify(input)       # {"route": "code", "confidence": 0.93}
output = routes[label.route].run(input) or routes.default.run(input)`,
    presets: [
      'My API returns 500 on /checkout and the logs show a timeout. What should we do?',
      'Refactor this function to use async/await: fetch(url).then(r => r.json())',
      'Compare the cost of running gpt-4o versus glm-4.5-air for 2M tokens/day.'
    ],
    diagram: {
      width: 700, height: 360,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 157, w: 90, label: 'Input' },
        { id: 'router', type: 'router', x: 150, y: 157, w: 130, label: 'Router', sub: 'Classify intent' },
        { id: 'h1', type: 'llm', x: 380, y: 30, w: 150, label: 'Code Handler' },
        { id: 'h2', type: 'llm', x: 380, y: 157, w: 150, label: 'Analysis Handler' },
        { id: 'h3', type: 'llm', x: 380, y: 284, w: 150, label: 'Ops Handler' },
        { id: 'output', type: 'io', x: 590, y: 157, w: 100, label: 'Answer' }
      ],
      edges: [
        { from: 'input', to: 'router' },
        { from: 'router', to: 'h1', label: 'code' },
        { from: 'router', to: 'h2', label: 'analysis' },
        { from: 'router', to: 'h3', label: 'ops' },
        { from: 'h1', to: 'output' },
        { from: 'h2', to: 'output' },
        { from: 'h3', to: 'output' }
      ]
    }
  },
  {
    id: 'parallelization',
    icon: '⚡',
    name: 'Parallelization',
    tagline: 'Run independent steps simultaneously',
    concept: {
      what: 'Multiple tasks or prompts run at the same time, and their results are later combined to produce the final output. Two flavors: sectioning (independent subtasks) and voting (several attempts, best answer wins).',
      why: 'Reduces wall-clock latency dramatically - total time approaches the slowest branch instead of the sum of all steps. Voting also improves coverage by exploring multiple approaches at once.',
      when: 'Common in evaluation (multiple judges), retrieval (several sources at once), and multi-agent systems where workers do not depend on each other.',
      how: 'Fan out with Promise.all-style concurrency, give each branch its own focused prompt, then aggregate deterministically: merge sections, majority vote, or a final synthesizer call.'
    },
    strengths: ['Wall-clock latency approaches slowest branch', 'Voting improves reliability and coverage', 'Perfect fit for cheap parallel models'],
    tradeoffs: ['Only works when steps are truly independent', 'Aggregation logic can get subtle', 'Peak token spend is higher'],
    useCases: ['Multi-judge evaluation of a draft', 'Parallel search across several sources', 'A/B/C candidate generation + vote'],
    blueprint: `branches = [
  Branch(prompt=CORRECTNESS_JUDGE, model="gpt-4.1-mini"),
  Branch(prompt=SECURITY_JUDGE,    model="glm-4.5-air"),
  Branch(prompt=PERFORMANCE_JUDGE, model="deepseek-chat"),
]

results = await Promise.all(b.run(task) for b in branches)
output = aggregator.merge(results)   # weighted vote or synthesis`,
    presets: [
      'Review this design from three angles at once: correctness, security, and performance.',
      'Generate three taglines for an AI engineering course and pick the best.'
    ],
    diagram: {
      width: 700, height: 360,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 157, w: 90, label: 'Task' },
        { id: 'fanout', type: 'join', x: 150, y: 157, w: 100, label: 'Fan-out' },
        { id: 'w1', type: 'llm', x: 330, y: 30, w: 160, label: 'Evaluator A', sub: 'correctness' },
        { id: 'w2', type: 'llm', x: 330, y: 157, w: 160, label: 'Evaluator B', sub: 'security' },
        { id: 'w3', type: 'llm', x: 330, y: 284, w: 160, label: 'Evaluator C', sub: 'performance' },
        { id: 'aggregator', type: 'join', x: 560, y: 157, w: 120, label: 'Aggregate' }
      ],
      edges: [
        { from: 'input', to: 'fanout' },
        { from: 'fanout', to: 'w1', label: 'async' },
        { from: 'fanout', to: 'w2' },
        { from: 'fanout', to: 'w3' },
        { from: 'w1', to: 'aggregator' },
        { from: 'w2', to: 'aggregator' },
        { from: 'w3', to: 'aggregator' }
      ]
    }
  },
  {
    id: 'orchestrator',
    icon: '🎼',
    name: 'Orchestrator-Worker',
    tagline: 'Central brain, dynamic workers',
    concept: {
      what: 'A central orchestrator plans the whole job: it breaks the goal into subtasks, assigns them to specialized worker agents, tracks dependencies, and synthesizes the final result.',
      why: 'Unlike static parallelization, decomposition is dynamic - the plan adapts to the actual task. You get parallelism where possible, sequencing where needed, and one accountable brain.',
      when: 'Complex goals where the number and shape of subtasks cannot be known in advance: research reports, large refactors, migration projects, release pipelines.',
      how: 'The orchestrator outputs a structured task list (JSON). Workers execute tasks - in parallel where independent. Results return to the orchestrator, which resolves gaps and synthesizes.'
    },
    strengths: ['Dynamic decomposition adapts to the task', 'Parallel execution where safe', 'One accountable coordinator'],
    tradeoffs: ['Orchestrator is a single point of failure', 'More moving parts to debug', 'Planning call adds cost and latency'],
    useCases: ['Multi-file code migration', 'Research report with sections', 'Release + review pipeline'],
    blueprint: `orchestrator = Agent(model="claude-sonnet-5-5", output="json")
workers = WorkerPool({
  "research": Agent(model="deepseek-chat"),
  "write":    Agent(model="gpt-4o"),
  "review":   Agent(model="glm-5.4"),
})

plan = orchestrator.decompose(goal)
# -> [{"id": 1, "worker": "research", "task": "..."}, ...]

results = workers.execute(plan)      # parallel where independent
final  = orchestrator.synthesize(goal, results)`,
    presets: [
      'Produce an onboarding guide for our platform: outline sections, research each, and assemble the final document.',
      'Migrate a 5-file Node.js service to TypeScript with tests.'
    ],
    diagram: {
      width: 720, height: 360,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 157, w: 90, label: 'Goal' },
        { id: 'orch', type: 'agent', x: 160, y: 157, w: 140, label: 'Orchestrator', sub: 'decompose & assign' },
        { id: 'w1', type: 'agent', x: 400, y: 30, w: 140, label: 'Worker A' },
        { id: 'w2', type: 'agent', x: 400, y: 157, w: 140, label: 'Worker B' },
        { id: 'w3', type: 'agent', x: 400, y: 284, w: 140, label: 'Worker C' },
        { id: 'synthesis', type: 'join', x: 610, y: 157, w: 100, label: 'Synthesis' }
      ],
      edges: [
        { from: 'input', to: 'orch' },
        { from: 'orch', to: 'w1', label: 'task' },
        { from: 'orch', to: 'w2' },
        { from: 'orch', to: 'w3' },
        { from: 'w1', to: 'synthesis' },
        { from: 'w2', to: 'synthesis' },
        { from: 'w3', to: 'synthesis' }
      ]
    }
  },
  {
    id: 'reflection',
    icon: '🪞',
    name: 'Reflection Pattern',
    tagline: 'Generate, critique, improve',
    concept: {
      what: 'A model reviews its own outputs, evaluates quality against a rubric, and improves the work before producing the final response: generator -> critic -> refiner.',
      why: 'Identifies errors, gaps and inconsistencies that a single pass misses. Self-correction loops measurably improve reliability on long-form generation and planning tasks - the critic acts as a built-in reviewer.',
      when: 'Quality-critical outputs: production emails, architecture documents, long-form writing, migration plans - anywhere a bad first draft is expensive.',
      how: 'Generate v1. A critic (sometimes a different, stronger model) scores v1 against explicit criteria and returns structured feedback. A refiner rewrites using that feedback. Stop when the score clears the threshold.'
    },
    strengths: ['Self-correction catches first-draft errors', 'Rubric makes quality measurable', 'Works with any model pair'],
    tradeoffs: ['2-3x the cost and latency of one pass', 'A harsh critic can loop forever - cap iterations', 'Critique quality bounds improvement'],
    useCases: ['Polishing customer-facing content', 'Improving architecture proposals', 'Self-review before merge'],
    blueprint: `generator = Agent(model="gpt-4o",        prompt=WRITER)
critic    = Agent(model="claude-sonnet-5-5", output="json")
refiner   = Agent(model="gpt-4o",           prompt=REWRITER)

v1 = generator.run(task)
feedback = critic.run(v1)
# {"score": 6.5, "issues": ["no error handling", "vague steps"]}

while feedback.score < 8.5 and iterations < MAX:
    v1 = refiner.run(v1, feedback)
    feedback = critic.run(v1)
output = v1`,
    presets: [
      'Write a migration plan from REST to GraphQL for a payments API, then improve it until solid.',
      'Draft an incident post-mortem for a 2-hour outage, then self-review it.'
    ],
    diagram: {
      width: 720, height: 370,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 162, w: 90, label: 'Task' },
        { id: 'gen', type: 'llm', x: 160, y: 70, w: 140, label: 'Generator', sub: 'draft v1' },
        { id: 'critic', type: 'agent', x: 160, y: 254, w: 140, label: 'Critic', sub: 'rubric score' },
        { id: 'refiner', type: 'llm', x: 420, y: 162, w: 140, label: 'Refiner', sub: 'improved v2' },
        { id: 'output', type: 'io', x: 630, y: 162, w: 80, label: 'Final' }
      ],
      edges: [
        { from: 'input', to: 'gen' },
        { from: 'gen', to: 'critic', label: 'critique' },
        { from: 'critic', to: 'refiner', label: 'issues' },
        { from: 'critic', to: 'gen', dashed: true, label: 'revise loop', curve: -0.32 },
        { from: 'refiner', to: 'output' }
      ]
    }
  },
  {
    id: 'react',
    icon: '🔁',
    name: 'ReAct Pattern',
    tagline: 'Thought -> Action -> Observation',
    concept: {
      what: 'ReAct interleaves reasoning traces with tool actions: the agent thinks (Thought), acts (Action on a tool), observes the result (Observation), and repeats until it can answer confidently.',
      why: 'Every step is grounded in a real observation instead of a guess. It curbs hallucination and makes the trajectory auditable - you can read exactly why the agent did what it did.',
      when: 'The default shape for tool-using agents: questions requiring computation or lookup, grounded research, any task where the next step depends on real data.',
      how: 'Prompt the model to output strict JSON per turn (thought / action / args). Execute the action deterministically, append the observation, loop. Cap iterations and always define a finish action.'
    },
    strengths: ['Grounded in real tool observations', 'Fully auditable reasoning trajectory', 'Next step adapts to actual results'],
    tradeoffs: ['Each tool call adds latency', 'Bad JSON can stall the loop', 'Needs an iteration cap to stop loops'],
    useCases: ['Cost and latency calculators', 'Grounded research assistant', 'Ops agent querying live systems'],
    blueprint: `tools = [calculator, cost_estimator, architecture_docs, get_time]

for step in range(MAX_STEPS):
    decision = llm(system=REACT_SYSTEM, history=trajectory)
    # {"thought": "...", "action": "calculator",
    #  "args": {"expression": "150000 * 800"}}

    if decision.action == "finish":
        return decision.final

    observation = tools[decision.action].run(decision.args)
    trajectory.append(observation)   # Thought -> Action -> Observation`,
    presets: [
      'Estimate the monthly cost of running 3 agents on gpt-4o at 150k calls/day, 800 input + 200 output tokens per call.',
      'What time is it in Tokyo right now, and is that inside our maintenance window?'
    ],
    diagram: {
      width: 720, height: 370,
      nodes: [
        { id: 'input', type: 'io', x: 10, y: 162, w: 90, label: 'Question' },
        { id: 'thought', type: 'agent', x: 170, y: 70, w: 140, label: 'Thought', sub: 'reason about goal' },
        { id: 'action', type: 'tools', x: 420, y: 70, w: 140, label: 'Action', sub: 'call a tool' },
        { id: 'observation', type: 'llm', x: 420, y: 254, w: 140, label: 'Observation', sub: 'tool result' },
        { id: 'final', type: 'io', x: 630, y: 162, w: 80, label: 'Answer' }
      ],
      edges: [
        { from: 'input', to: 'thought' },
        { from: 'thought', to: 'action', label: 'act' },
        { from: 'action', to: 'observation', label: 'result' },
        { from: 'observation', to: 'thought', dashed: true, label: 'loop', curve: -0.32 },
        { from: 'thought', to: 'final', label: 'confident' }
      ]
    }
  }
];

export const PATTERN_COMPARISON = {
  columns: ['Pattern', 'Latency', 'Token Cost', 'Determinism', 'Autonomy', 'Best For'],
  rows: [
    { id: 'single', latency: 'Medium', cost: 'Low', determinism: 'High', autonomy: 'Medium', bestFor: 'Well-defined tasks with tools' },
    { id: 'multi', latency: 'High', cost: 'High', determinism: 'Low', autonomy: 'High', bestFor: 'Complex systems, parallelism, negotiation' },
    { id: 'chaining', latency: 'Medium', cost: 'Medium', determinism: 'High', autonomy: 'Low', bestFor: 'Fixed pipelines with quality gates' },
    { id: 'routing', latency: 'Low', cost: 'Low', determinism: 'High', autonomy: 'Low', bestFor: 'Intent-based dispatch' },
    { id: 'parallelization', latency: 'Low (wall)', cost: 'Medium', determinism: 'High', autonomy: 'Low', bestFor: 'Independent work, voting' },
    { id: 'orchestrator', latency: 'Low (parallel)', cost: 'High', determinism: 'Medium', autonomy: 'High', bestFor: 'Dynamic decomposition of big goals' },
    { id: 'reflection', latency: 'High', cost: 'High', determinism: 'Medium', autonomy: 'Low', bestFor: 'Quality-critical generation' },
    { id: 'react', latency: 'Medium-High', cost: 'Medium', determinism: 'Medium', autonomy: 'High', bestFor: 'Grounded tool-using agents' }
  ]
};

export const PATTERNS_HEADER = {
  title: '🧩 Agentic Design Patterns',
  subtitle: 'Eight architectural patterns for AI engineers: from a single agent loop to ReAct - learn, run, and compare them.'
};

export const getPattern = (id) => PATTERNS.find((p) => p.id === id);

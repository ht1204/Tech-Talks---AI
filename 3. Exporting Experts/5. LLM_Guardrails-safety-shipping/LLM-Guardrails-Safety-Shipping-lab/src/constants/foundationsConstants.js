// Foundations content — derived from the talk slides (LLM Guardrails, Safety & Shipping).

export const FOUNDATIONS_HEADER = {
  icon: '🛡️',
  title: 'Foundations',
  subtitle: 'What LLM guardrails are, the risks they address, and where they sit in your system'
};

export const GUARDRAIL_DEF = {
  icon: '🛡️',
  title: 'What is an LLM guardrail?',
  text: 'LLM or AI guardrails are safety controls that keep an AI system\u2019s inputs and outputs within acceptable bounds. They validate what a model receives, filter or block unsafe responses, enforce structure, and stop sensitive data from leaking. Guardrails make AI behavior predictable and safe — without changing the underlying model.'
};

export const SHIPPING_CONTEXT = {
  icon: '🚢',
  title: 'When you ship LLM features',
  intro: 'A lot of the work goes into keeping the model\u2019s behavior predictable. You deal with questions like:',
  questions: [
    'How do I prevent sensitive fields from slipping into responses?',
    'How do I catch hallucinated values before they hit an API?',
    'How do I make sure the model returns data in the structure my service expects?'
  ],
  outro: 'You define the schema or constraints you need, and the framework validates both the inputs going into the model and the outputs coming back. It also guides the model toward producing structured data (JSON, function-call arguments, typed outputs) that your application can use without extra cleanup.'
};

export const GUARDRAIL_TYPES = [
  {
    id: 'input-validation', icon: '📥', title: 'Input Validation', stage: 'input', color: 'cyan',
    text: 'Checks and cleans what reaches the model: length limits, allowed formats, and blocking malformed or adversarial prompts before inference runs.',
    example: 'Max length, format checks, injection patterns'
  },
  {
    id: 'output-moderation', icon: '🧹', title: 'Output Moderation & Filtering', stage: 'output', color: 'danger',
    text: 'Inspects the model\u2019s response for content that violates your policy — hate speech, harassment, disallowed recommendations — and blocks or rewrites it.',
    example: 'Toxicity policy, banned recommendations'
  },
  {
    id: 'topical-domain', icon: '🎯', title: 'Topical & Domain Constraints', stage: 'both', color: 'amber',
    text: 'Keep the model on-scope. A support assistant stays on product questions and declines unrelated requests like legal or medical advice.',
    example: 'Allow-lists, deny-lists, topic classification'
  },
  {
    id: 'safety-toxicity', icon: '☠️', title: 'Safety & Toxicity Checks', stage: 'output', color: 'danger',
    text: 'Score responses for toxic, biased, or abusive language and reject anything above a set threshold.',
    example: 'Toxicity score > 0.7 → reject'
  },
  {
    id: 'format-schema', icon: '📐', title: 'Format & Schema Validation', stage: 'output', color: 'violet',
    text: 'Confirm the output matches the structure your application expects — valid JSON, required fields, typed values — so downstream services do not break.',
    example: 'JSON Schema, required keys, typed values'
  },
  {
    id: 'pii-handling', icon: '🕵️', title: 'PII & Sensitive-Data Handling', stage: 'both', color: 'amber',
    text: 'Detect personal or confidential data (emails, phone numbers, account IDs, secrets) in inputs or outputs and mask, redact, or block it.',
    example: 'Presidio-style detectors, masking, redaction'
  },
  {
    id: 'security-guardrails', icon: '🔒', title: 'Security Guardrails', stage: 'input', color: 'danger',
    text: 'Defend against prompt injection, jailbreak attempts, and instructions that try to override system rules. Agents that investigate production incidents also need permission and query boundaries.',
    example: 'Injection patterns, jailbreak detection'
  }
];

export const WHY_GUARDRAILS = {
  icon: '❓',
  title: 'Why do you need guardrails?',
  intro: 'LLMs are flexible, but they don\u2019t follow strict contracts the way traditional software components do. Outputs can shift depending on wording, context, or user intent. Guardrails bring structure and predictability back into that workflow.',
  issues: [
    { icon: '🎲', title: 'Variable quality', text: 'Outputs that mix correct information with fabricated values.' },
    { icon: '✍️', title: 'User-driven prompt changes', text: 'Inputs that try to override instructions or push the model off-scope.' },
    { icon: '🌌', title: 'Uncontrolled content', text: 'References, names, or details the model pulls from training rather than your system.' },
    { icon: '🧩', title: 'Inconsistent structure', text: 'Fields appear or disappear across runs, even with the same prompt.' }
  ]
};

export const SUPPORT_BOT_CASE = {
  icon: '🤖',
  title: 'The common case: a customer-support bot',
  text: 'You want it to answer product questions, follow internal guidelines, stay within your domain, and avoid adding details it shouldn\u2019t. You also need the output in a structure your backend can parse without guesswork.',
  bullets: [
    'Validating input before it reaches the model',
    'Keeping the model anchored to the behaviors your application relies on',
    'Blocking or correcting responses that fall outside your allowed patterns',
    'Checking the output for structure, field types, and prohibited content'
  ]
};

export const CHECK_ACTION_MODEL = {
  icon: '⚖️',
  title: 'A guardrail is a check + an action',
  text: 'It inspects something — an input, an output, or a pending action — then allows, blocks, rewrites, or escalates. It lives in your code, around the model, never inside it.',
  actions: [
    { id: 'allow', icon: '✅', label: 'Allow', text: 'Output passes unchanged.', cls: 'badge-pass' },
    { id: 'block', icon: '⛔', label: 'Block', text: 'Fail hard — never reaches the user or API.', cls: 'badge-danger' },
    { id: 'redact', icon: '🖍️', label: 'Rewrite / Redact', text: 'Strip or mask what\u2019s sensitive, keep the rest.', cls: 'badge-amber' },
    { id: 'escalate', icon: '🔔', label: 'Escalate', text: 'Hand the decision to a human.', cls: 'badge-violet' }
  ],
  layers: [
    {
      icon: '⚙️', title: 'Deterministic checks', text: 'Regex, schemas, allow/deny lists, PII scanners. Fast, cheap, predictable — use them first.',
      cls: 'badge-amber'
    },
    {
      icon: '🧠', title: 'Model-based checks', text: 'Classifiers and LLM judges for the semantic calls: is this injection? unsafe? off-domain?',
      cls: 'badge-violet'
    },
    {
      icon: '🧅', title: 'Defense in depth', text: 'Layer them. Adaptive attacks reliably bypass any single defense — the consensus (echoed in Five Eyes guidance on agentic AI) is layers plus human oversight, not a silver bullet.',
      cls: 'badge-danger'
    }
  ]
};

export const VALIDATOR_CATEGORIES = [
  {
    id: 'content-safety', icon: '🛡️', title: 'Content Safety', color: 'danger',
    checks: 'Unwanted language, topics, or restricted terms.',
    examples: 'Toxicity detection, blocking competitor names, topic alignment.'
  },
  {
    id: 'security-controls', icon: '🔒', title: 'Security Controls', color: 'danger',
    checks: 'Adversarial inputs trying to override system instructions.',
    examples: 'Prompt injection, SQL-style commands, jailbreak patterns.'
  },
  {
    id: 'privacy-protection', icon: '🕵️', title: 'Privacy Protection', color: 'amber',
    checks: 'Personal or sensitive data (PII) in outputs.',
    examples: 'Detect/mask/redact emails, phones, account IDs (Presidio, GLiNER).'
  },
  {
    id: 'quality-grounding', icon: '🎯', title: 'Quality & Grounding (RAG)', color: 'violet',
    checks: 'Alignment with retrieved context and source facts.',
    examples: 'Flagging hallucinations, enforcing source consistency.'
  },
  {
    id: 'format-structure', icon: '📐', title: 'Format & Structure', color: 'cyan',
    checks: 'Output shape expected by downstream services.',
    examples: 'Valid JSON, Pydantic models, required keys/types, function-call schemas.'
  }
];

export const CUSTOM_VALIDATORS = {
  icon: '🧰',
  title: 'How to create custom validators',
  intro: 'Beyond built-in options, you can define custom validators when your application has domain-specific rules. A custom validator is a coding artifact that contains the validation logic plus what should happen when the check fails — full control over how responses are evaluated and how errors surface.',
  examples: [
    'Verifying calculations or thresholds in finance or pricing engines',
    'Enforcing formatting rules that are unique to your APIs or pipelines',
    'Flagging content that violates internal communication or compliance rules',
    'Checking domain-specific terminology, such as medical or legal phrasing'
  ],
  outro: 'Custom validators slot into the same workflow as built-in ones, so you can mix and match them as your application evolves.'
};

export const INTEGRATIONS = [
  {
    icon: '🔌', name: 'OpenAI SDK', text: 'Wrap your existing API calls with a Guard to validate inputs and outputs.', badge: 'wrapper'
  },
  {
    icon: '🔀', name: 'LiteLLM', text: 'Apply guardrails to any supported model provider through its unified interface.', badge: 'router'
  },
  {
    icon: '⛓️', name: 'LangChain', text: 'Use GuardRunnable to add validation inside LCEL chains.', badge: 'chains'
  }
];

export const INTEGRATIONS_NOTE =
  'Because the framework is modular, you can introduce validation gradually. Start with one endpoint or one workflow, then expand as you find more areas where typed outputs or safety checks help.';

export const OWASP_RISKS = [
  { icon: '🌀', name: 'Misinformation & Hallucination', text: 'Check responses against known sources or retrieved documents to keep answers grounded.', guard: 'Groundedness' },
  { icon: '📤', name: 'Insecure Output Handling', text: 'Validate structured outputs before they trigger downstream actions such as SQL queries or API calls.', guard: 'Schema' },
  { icon: '🕳️', name: 'Data Leakage', text: 'Catch responses that reveal training data, internal context, or earlier conversation segments.', guard: 'PII' },
  { icon: '🎛️', name: 'Excessive Agency', text: 'Limit the actions an agent can initiate; optionally require human approval for high-impact calls.', guard: 'HITL' },
  { icon: '🕶️', name: 'Sensitive Information Disclosure', text: 'Remove PII, internal identifiers, or proprietary references before outputs reach a user or API.', guard: 'PII' },
  { icon: '⚖️', name: 'Bias', text: 'Outputs that reflect unfair or one-sided perspectives alienate users and damage credibility and inclusivity.', guard: 'Moderation' },
  { icon: '💉', name: 'Prompt Injection', text: 'Detect and block attempts to alter system instructions or bypass role constraints.', guard: 'Injection' },
  { icon: '🔓', name: 'Jailbreaking', text: 'Inputs crafted to bypass safety restrictions and elicit harmful or unauthorized outputs.', guard: 'Injection' },
  { icon: '💥', name: 'Syntax Errors', text: 'Outputs with broken syntax or malformed responses render applications unusable.', guard: 'Schema' },
  { icon: '🚨', name: 'Illegal Activity', text: 'Outputs that promote or facilitate unlawful actions expose you to legal and regulatory risk.', guard: 'Moderation' }
];

export const TOOLING_LANDSCAPE = {
  icon: '🏗️',
  title: 'You don\u2019t build this from scratch',
  intro: 'Managed components cover the most common guardrail needs — combine them instead of reimplementing detectors.',
  rows: [
    { need: 'PII redaction (ingress)', what: 'Strip or tokenize PII & secrets', tools: 'Microsoft Presidio' },
    { need: 'Injection detection', what: 'Classify prompts & tool output', tools: 'Prompt Guard, Lakera Guard' },
    { need: 'Policy orchestration', what: 'Programmable input/output rails', tools: 'NeMo Guardrails, Guardrails AI' },
    { need: 'Output safety', what: 'Classify responses for harm', tools: 'Llama Guard, ShieldGemma' },
    { need: 'Managed gateway', what: 'All-in-one, provider-scoped', tools: 'Bedrock Guardrails, Azure AI Content Safety' }
  ]
};

// "Where guardrails live" — the interactive pipeline map (slide 7).
export const PIPELINE_MAP = {
  caption: 'Input guardrails decide what reaches the model; output guardrails decide what leaves it. A third gate — human approval — sits just before any critical action.',
  nodes: [
    { id: 'user', type: 'input', icon: '👤', x: 16, y: 84, w: 150, h: 64, label: 'User Message', sub: 'untrusted input' },
    { id: 'docs', type: 'input', icon: '📄', x: 196, y: 8, w: 200, h: 44, label: 'Docs & tool results', sub: 'retrieved context' },
    { id: 'input-guard', type: 'guard', icon: '🛡️', x: 206, y: 108, w: 180, h: 64, label: 'Input Guard', sub: 'injection · PII · secrets' },
    { id: 'model', type: 'model', icon: '🤖', x: 430, y: 108, w: 160, h: 64, label: 'Model / Agent', sub: 'plan · act · observe' },
    { id: 'output-guard', type: 'guard', icon: '🧹', x: 630, y: 108, w: 180, h: 64, label: 'Output Guard', sub: 'hallucination · format · domain' },
    { id: 'hitl', type: 'hitl', icon: '👤', x: 430, y: 232, w: 170, h: 64, label: 'Human Approval', sub: 'approve · deny · edit' },
    { id: 'action', type: 'action', icon: '⚡', x: 640, y: 232, w: 170, h: 64, label: 'Consequential Action', sub: 'git push · DB write · payment' },
    { id: 'answer', type: 'answer', icon: '💬', x: 196, y: 232, w: 190, h: 64, label: 'Safe Answer', sub: 'masked · grounded · on-domain' }
  ],
  edges: [
    { from: 'user', to: 'input-guard', fromSide: 'right', toSide: 'left' },
    { from: 'docs', to: 'input-guard', fromSide: 'bottom', toSide: 'top', dashed: true, label: 'retrieved' },
    { from: 'input-guard', to: 'model', fromSide: 'right', toSide: 'left', label: 'clean input' },
    { from: 'model', to: 'output-guard', fromSide: 'right', toSide: 'left' },
    { from: 'output-guard', to: 'hitl', fromSide: 'bottom', toSide: 'top', label: 'irreversible?' },
    { from: 'hitl', to: 'action', fromSide: 'right', toSide: 'left', label: 'approved' },
    { from: 'output-guard', to: 'answer', fromSide: 'bottom', toSide: 'right', dashed: true, label: 'safe reply', curve: 0.35 },
    { from: 'answer', to: 'user', fromSide: 'left', toSide: 'bottom', dashed: true, curve: 0.3 }
  ],
  stages: {
    user: {
      title: 'Untrusted input', icon: '👤',
      text: 'Everything that arrives is untrusted: user messages, retrieved documents, and tool results. Indirect injection can hide in any of them — not just the prompt box.',
      checks: ['Treat all sources as adversarial', 'Validate length & format before inference', 'Scan for secrets and PII on the way in']
    },
    'input-guard': {
      title: 'Input Guard', icon: '🛡️',
      text: 'Decides what reaches the model. Fast deterministic checks run first (regex, allow/deny lists, PII scanners); ambiguous cases can go to an LLM judge.',
      checks: ['Prompt-injection & jailbreak patterns', 'Secrets & credentials (sk-…, ghp_…)', 'PII masking before inference', 'Topic / domain scope']
    },
    model: {
      title: 'Model / Agent', icon: '🤖',
      text: 'The model plans, acts, observes, and corrects. Guardrails never change the model — they wrap it. A strong system prompt is a control, but not a guardrail: it can be overridden.',
      checks: ['System prompt = intent, not enforcement', 'Structured output instructions (JSON contract)', 'Deterministic guardrails around, not inside']
    },
    'output-guard': {
      title: 'Output Guard', icon: '🧹',
      text: 'Decides what leaves the model: hallucinated values, unsafe code, off-domain advice, toxic content, broken JSON, and leaked PII are caught here before anything downstream sees them.',
      checks: ['Schema & typed-field validation', 'Groundedness vs retrieved sources', 'Toxicity / moderation thresholds', 'PII leak detection & masking']
    },
    hitl: {
      title: 'Human Approval', icon: '👤',
      text: 'A third gate just before any critical action. Automate the reversible; gate the irreversible behind a person — with an audit log of who approved what, when, and why.',
      checks: ['Tier actions by blast radius', 'Dry-run preview before commit', 'Approve / deny / edit with the exact diff', 'Immutable audit log']
    },
    action: {
      title: 'Consequential Action', icon: '⚡',
      text: 'git pushes, DB writes, payments, external messages. These leave the system and are hard to undo — which is exactly why they sit behind the human gate.',
      checks: ['Least-privilege credentials per action', 'Idempotent commands — retry is safe', 'Scoped tools (OWASP\u2019s fix for excessive agency)']
    },
    answer: {
      title: 'Safe Answer', icon: '💬',
      text: 'What the user finally sees: masked where needed, grounded in your sources, on-domain, and in the structure your service expects.',
      checks: ['Masked PII in the reply text', 'Grounded claims only', 'Schema-valid payload for the backend']
    },
    docs: {
      title: 'Docs & tool results', icon: '📄',
      text: 'Retrieved context is also untrusted — indirect prompt injection can arrive inside a document or a tool result, not just from the user.',
      checks: ['Same injection scan as user input', 'Content provenance & freshness', 'Grounding sources for the output guard']
    }
  }
};

// Compact 5-node pipeline used by the Validator Lab workbench.
// height matches the content (nodes at y=26, h=56) so the viewBox has no
// wasted vertical space — the SVG then scales to full container width.
export const WORKBENCH_PIPELINE = {
  height: 108,
  nodes: [
    { id: 'wb-input', type: 'input', icon: '📥', x: 12, y: 26, w: 108, h: 56, label: 'Input', sub: 'user message' },
    { id: 'wb-input-guard', type: 'guard', icon: '🛡️', x: 156, y: 26, w: 128, h: 56, label: 'Input Guard', sub: 'validators' },
    { id: 'wb-model', type: 'model', icon: '🤖', x: 320, y: 26, w: 118, h: 56, label: 'Model', sub: 'generates' },
    { id: 'wb-output-guard', type: 'guard', icon: '🧹', x: 474, y: 26, w: 128, h: 56, label: 'Output Guard', sub: 'validators' },
    { id: 'wb-verdict', type: 'answer', icon: '✅', x: 638, y: 26, w: 112, h: 56, label: 'Verdict', sub: 'allow / block' }
  ],
  edges: [
    { from: 'wb-input', to: 'wb-input-guard' },
    { from: 'wb-input-guard', to: 'wb-model', label: 'clean' },
    { from: 'wb-model', to: 'wb-output-guard' },
    { from: 'wb-output-guard', to: 'wb-verdict', label: 'filtered' }
  ]
};

export const REFERENCES = [
  { label: 'Confident AI — The Ultimate Guide to LLM Guardrails', url: 'https://www.confident-ai.com/blog/llm-guardrails-the-ultimate-guide-to-safeguard-llm-systems' },
  { label: 'Last9 — What Are AI Guardrails?', url: 'https://last9.io/blog/what-are-ai-guardrails/' },
  { label: 'Datadog — LLM Guardrails Best Practices', url: 'https://www.datadoghq.com/blog/llm-guardrails-best-practices/' },
  { label: 'Glukhov — LLM Guardrails in Practice', url: 'https://www.glukhov.org/llm-architecture/guardrails/llm-guardrails-in-practice/' },
  { label: 'OWASP GenAI — LLM Top 10', url: 'https://genai.owasp.org/llm-top-10/' },
  { label: 'Medium — Llama Guard & NeMo Essentials', url: 'https://medium.com/data-science-collective/essential-guide-to-llm-guardrails-llama-guard-nemo-d16ebb7cbe82' },
  { label: 'AO Sheriman — EU AI Act: High-Risk Obligations', url: 'https://www.aoshearman.com/en/insights/ao-shearman-on-tech/zooming-in-on-ai-10-eu-ai-act-what-are-the-obligations-for-high-risk-ai-systems' }
];

/**
 * Skills Constants
 * Educational content about AI Agents and Skills, plus example skills.
 *
 * A "Skill" here follows the Anthropic Agent Skills convention:
 * a folder containing a SKILL.md file with YAML frontmatter (name + description)
 * and a Markdown body of instructions, plus optional scripts/resources.
 */

export const AGENT_SKILL_INTRO = [
  {
    icon: '🤖',
    title: 'What is an AI Agent?',
    text: 'An AI Agent is an LLM-powered system that can reason, decide, and act. It has a goal, a set of tools, and an orchestration loop (plan → act → observe → repeat) to accomplish tasks.'
  },
  {
    icon: '🧩',
    title: 'What is a Skill?',
    text: 'A Skill packages repeatable, specialized knowledge into a reusable bundle. Instead of re-explaining a procedure every time, you drop the skill into the agent and it knows exactly how to do that job.'
  },
  {
    icon: '🔁',
    title: 'How they connect',
    text: 'The agent provides the reasoning loop and tool access; skills provide the "how-to" expertise. When a task matches a skill description, the agent loads that skill and follows its instructions.'
  }
];

export const SKILL_ANATOMY = [
  {
    key: 'name',
    icon: '🏷️',
    label: 'name',
    title: 'Identifier',
    text: 'A unique, kebab-case name (e.g. pdf-text-extractor). Used to reference the skill.',
    example: 'name: pdf-text-extractor'
  },
  {
    key: 'description',
    icon: '📝',
    label: 'description',
    title: 'When to use it',
    text: 'A short description loaded into the agent context. It is the trigger: the agent reads it to decide whether this skill applies to the current task.',
    example: 'description: Extract text from PDF files and summarize the content'
  },
  {
    key: 'instructions',
    icon: '📋',
    label: 'instructions',
    title: 'How to do it',
    text: 'The Markdown body of SKILL.md. Step-by-step procedures, rules, and examples the agent must follow.',
    example: '# Steps\n1. Locate the PDF\n2. Run extract.py\n3. Return the text'
  },
  {
    key: 'scripts',
    icon: '⚙️',
    label: 'scripts',
    title: 'Optional scripts',
    text: 'Executable scripts the agent can invoke to perform parts of the task deterministically.',
    example: 'scripts/extract.py'
  },
  {
    key: 'resources',
    icon: '📦',
    label: 'resources',
    title: 'Optional references',
    text: 'Reference files, schemas, or templates the agent can read to produce consistent output.',
    example: 'references/template.md'
  }
];

export const EXAMPLE_SKILLS = [
  {
    name: 'code-reviewer',
    description: 'Perform a structured code review focusing on correctness, security and maintainability. Use when the user pastes code or asks for a review.',
    instructions: [
      '# code-reviewer',
      '## When to use',
      'Trigger on code snippets, diffs or "review this code" requests.',
      '## Steps',
      '1. Read the code and state what it does in one sentence.',
      '2. Check correctness: logic errors, off-by-one, null/undefined handling.',
      '3. Check security: SQL injection, XSS, unsafe eval, secrets in code.',
      '4. Check maintainability: naming, duplication, missing error handling.',
      '5. Report findings grouped as Critical / Warning / Nit with file:line.',
      '## Output format',
      '- Each finding: severity, location, explanation, suggested fix.',
      '- End with a one-paragraph overall assessment.'
    ].join('\n'),
    scripts: [],
    resources: ['references/review-checklist.md']
  },
  {
    name: 'sql-query-builder',
    description: 'Generate safe, parameterized SQL queries from a natural-language request against a known schema.',
    instructions: [
      '# sql-query-builder',
      '## When to use',
      'Trigger when the user asks for a query, report or data extraction.',
      '## Steps',
      '1. Identify entities, filters, joins and sort order from the request.',
      '2. Map every column to the schema in references/schema.sql.',
      '3. Write the SELECT using parameterized placeholders (never inline values).',
      '4. Validate: no SELECT *, no cartesian joins, LIMIT applied.',
      '5. Return the query plus a plain-English explanation of what it returns.',
      '## Rules',
      '- Reject requests for tables or columns not present in the schema.',
      '- Always mention the underlying table/column names used.'
    ].join('\n'),
    scripts: [],
    resources: ['references/schema.sql']
  },
  {
    name: 'commit-message-generator',
    description: 'Generate Conventional Commits messages from a description of changes or a git diff summary.',
    instructions: [
      '# commit-message-generator',
      '## When to use',
      'Trigger when the user describes changes and asks for a commit message.',
      '## Steps',
      '1. Determine the change type: feat, fix, docs, refactor, test, chore.',
      '2. Write a subject line: "<type>(<scope>): <summary>" (max 72 chars).',
      '3. Add a body explaining WHY the change was made, not just what.',
      '4. Append BREAKING CHANGE footer only if the public API changed.',
      '## Rules',
      '- Subject uses imperative mood ("add", not "added").',
      '- No period at the end of the subject.',
      '- Keep the body wrapped at 72 characters.'
    ].join('\n'),
    scripts: [],
    resources: ['references/conventional-commits.md']
  },
  {
    name: 'meeting-notes-summarizer',
    description: 'Turn a raw meeting transcript into structured notes: summary, decisions, and action items with owners.',
    instructions: [
      '# meeting-notes-summarizer',
      '## When to use',
      'Trigger when the user pastes a transcript or long meeting text.',
      '## Steps',
      '1. Read the transcript and identify the main topic and goal.',
      '2. Extract decisions, each with a one-line rationale.',
      '3. Extract action items in the format: task -> owner -> due date.',
      '4. List open questions that were not resolved.',
      '5. Summarize the whole meeting in 3 bullet points at the top.',
      '## Output format',
      '- Summary, Decisions, Action Items, Open Questions.'
    ].join('\n'),
    scripts: [],
    resources: ['references/notes-template.md']
  },
  {
    name: 'pdf-text-extractor',
    description: 'Extract text from a PDF document and return a clean, structured summary. Use for invoices, contracts or reports.',
    instructions: [
      '# pdf-text-extractor',
      '## When to use',
      'Trigger when the user provides a PDF path or asks to read a PDF.',
      '## Steps',
      '1. Locate the target PDF file path.',
      '2. Run scripts/extract.py <file.pdf> to extract raw text.',
      '3. Normalize whitespace and remove headers/footers and page numbers.',
      '4. Identify key entities (dates, amounts, names) if relevant.',
      '5. Return the cleaned text plus a 3-bullet summary.',
      '## Rules',
      '- Never guess content that is not present in the extracted text.'
    ].join('\n'),
    scripts: ['scripts/extract.py'],
    resources: []
  }
];

export const SKILL_CONFIG_DEFAULTS = {
  name: 'my-custom-skill',
  description: 'Describe when this skill should be used.',
  instructions: [
    '# my-custom-skill',
    '## Steps',
    '1. Step one...',
    '2. Step two...',
    '3. Return the result.'
  ].join('\n'),
  scripts: [],
  resources: []
};

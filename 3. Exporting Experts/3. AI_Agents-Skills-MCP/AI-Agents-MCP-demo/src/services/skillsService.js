/**
 * Skills Service
 * Invokes a configured skill in mock mode (simulated) or real mode (server + Anthropic).
 */

import { API_CONFIG } from '../constants/agentConstants';

const SKILLS_ENDPOINT = import.meta.env.VITE_SKILLS_URL || 'http://localhost:3001/api/skills/invoke';

/**
 * Simulates a skill execution locally (no network / API key needed).
 * @param {object} skill - { name, description, instructions }
 * @param {string} input - User input for the skill
 * @returns {string} Simulated transcript
 */
export const invokeSkillMock = (skill, input) => {
  const steps = (skill.instructions || '')
    .split('\n')
    .filter((line) => /^\s*\d+\./.test(line))
    .map((line) => line.replace(/^\s*\d+\.\s*/, ''));

  const stepList = steps.length
    ? steps.map((s, i) => `${i + 1}. ${s}`).join('\n')
    : '1. Follow the skill instructions\n2. Return the result';

  return [
    `🧩 **Skill invoked:** \`${skill.name}\``,
    '',
    `**📝 Trigger:** "${skill.description}"`,
    '',
    '**⚙️ Execution (simulated):**',
    stepList,
    '',
    '**📥 Input:**',
    input,
    '',
    '**📤 Result (mock):**',
    'This is a simulated result. The agent would follow the instructions above and return a real answer here.',
    '',
    '🔑 **Tip:** switch to **Real API** mode to run this skill through the backend + Claude.'
  ].join('\n');
};

/**
 * Invokes a skill through the backend, which runs it with Claude (real mode).
 * @param {object} skill - { name, description, instructions }
 * @param {string} input - User input for the skill
 * @returns {Promise<string>} Assistant response text
 */
export const invokeSkillReal = async (skill, input) => {
  const response = await fetch(SKILLS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      skill,
      input,
      max_tokens: API_CONFIG.maxTokens
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || data?.error || 'Skill invocation failed';
    throw new Error(message);
  }

  const textBlock = data.content?.find((block) => block.type === 'text');
  return textBlock?.text || data.text || 'No response from skill.';
};

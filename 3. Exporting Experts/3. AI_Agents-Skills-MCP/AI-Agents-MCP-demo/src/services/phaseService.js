/**
 * Phase Simulation Service
 * Manages the visual progression through agent phases
 */

import { PHASE_CONFIGS } from '../constants/agentConstants';

/**
 * Simulates agent phases based on task type.
 * The animation is cancellable: pass a token and set token.cancelled = true
 * to stop it immediately (e.g. when the real API response arrives).
 * @param {string} taskType - Type of task ('create', 'debug', 'refactor', 'default')
 * @param {Function} setAgentPhase - State setter for current phase
 * @param {Function} setToolsUsed - State setter for tools used
 * @param {object} [token] - Optional { cancelled: boolean } cancellation token
 * @returns {Promise<void>}
 */
export const simulatePhases = async (taskType, setAgentPhase, setToolsUsed, token) => {
  const phases = PHASE_CONFIGS[taskType] || PHASE_CONFIGS['default'];

  for (const { phase, delay, tools } of phases) {
    if (token?.cancelled) return;
    setAgentPhase(phase);
    setToolsUsed(prev => [...prev, ...tools]);
    await new Promise(resolve => setTimeout(resolve, delay));
    if (token?.cancelled) return;
  }
};

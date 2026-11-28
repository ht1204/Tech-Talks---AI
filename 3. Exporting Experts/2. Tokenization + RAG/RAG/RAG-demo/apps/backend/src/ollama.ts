// Ollama API client for embeddings and text generation

import type { OllamaStatus } from '@rag-demo/shared-types';
import { config, getRequiredModels } from './config.js';
import type { OllamaEmbeddingResponse } from './types.js';

/**
 * Generate an embedding vector for a given text using Ollama.
 * Uses nomic-embed-text by default (768-dimensional vectors).
 */
export async function getEmbedding(text: string): Promise<number[]> {
  const response = await fetch(`${config.ollamaUrl}/api/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.embeddingModel,
      prompt: text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Ollama embedding failed (${response.status}): ${errorText}`
    );
  }

  const data = (await response.json()) as OllamaEmbeddingResponse;
  return data.embedding;
}

/**
 * Generate a text response using Ollama's LLM.
 * Streams the response internally but returns the full text.
 */
export async function generateText(prompt: string): Promise<string> {
  const response = await fetch(`${config.ollamaUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.generationModel,
      prompt,
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Ollama generation failed (${response.status}): ${errorText}`
    );
  }

  const data = (await response.json()) as { response: string };
  return data.response;
}

/**
 * Check if Ollama is running and the required models are available.
 * `healthy` means the Ollama server responds; `missingModels` lists the
 * configured models that are not pulled yet.
 */
export async function checkOllamaHealth(): Promise<OllamaStatus> {
  try {
    const response = await fetch(`${config.ollamaUrl}/api/tags`);
    if (!response.ok) {
      return { healthy: false, models: [], error: 'Ollama not responding' };
    }
    const data = (await response.json()) as {
      models: { name: string }[];
    };
    const models = data.models.map((m) => m.name);
    const missingModels = getRequiredModels().filter(
      (required) => !isInstalled(required, models)
    );
    return { healthy: true, models, missingModels };
  } catch {
    return {
      healthy: false,
      models: [],
      error: 'Cannot connect to Ollama. Is it running?',
    };
  }
}

/**
 * Ollama reports unpinned models as "<name>:latest", so "nomic-embed-text"
 * must match the installed "nomic-embed-text:latest".
 */
function isInstalled(required: string, installed: string[]): boolean {
  return installed.some(
    (name) => name === required || name.startsWith(`${required}:`)
  );
}

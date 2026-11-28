import type { TokenInfo } from "@/lib/tokenizer";

export interface PipelineStep {
  step: number;
  name: string;
  description: string;
}

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    step: 1,
    name: "Tokenization",
    description: "Text is split into tokens using a subword tokenizer",
  },
  {
    step: 2,
    name: "Token IDs",
    description: "Each token is mapped to a unique integer ID from the vocabulary",
  },
  {
    step: 3,
    name: "Embedding",
    description: "Token IDs are converted to high-dimensional vectors",
  },
  {
    step: 4,
    name: "Positional Encoding",
    description: "Position information is added to embeddings",
  },
  {
    step: 5,
    name: "Self-Attention",
    description: "Tokens attend to each other to understand context",
  },
  {
    step: 6,
    name: "Feed-Forward",
    description: "Information is processed through neural network layers",
  },
  {
    step: 7,
    name: "Output Probabilities",
    description: "Model predicts probabilities for next token",
  },
  {
    step: 8,
    name: "Token Selection",
    description: "Highest probability token is selected",
  },
];

/**
 * Deterministic pseudo-random value in [0, 1) derived from seeds.
 * Replaces Math.random() in render so visualizations stay stable
 * across re-renders (no flicker) and match between server/client render.
 */
export function seededUnit(seed: number, salt: number): number {
  let h = (Math.trunc(seed) ^ Math.imul(Math.trunc(salt) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Deterministic embedding component in [-1, 1] for a token id and dimension. */
export function mockEmbeddingValue(tokenId: number, dimension: number): number {
  return seededUnit(tokenId, dimension) * 2 - 1;
}

/**
 * Causal, row-normalized attention matrix: token i can only attend to
 * positions j <= i (transformers look back only), and every row sums to 1.
 */
export function mockAttentionMatrix(tokens: TokenInfo[]): number[][] {
  const n = Math.min(tokens.length, 8);
  const rows: number[][] = [];
  for (let i = 0; i < n; i++) {
    const raw: number[] = [];
    for (let j = 0; j < n; j++) {
      // later positions get a mild recency boost, like real attention patterns
      raw.push(j <= i ? 0.15 + 0.85 * seededUnit(tokens[i].id + tokens[j].id * 61, 7) : 0);
    }
    const sum = raw.reduce((a, b) => a + b, 0);
    rows.push(raw.map((v) => (sum > 0 ? v / sum : 0)));
  }
  return rows;
}

export interface NextTokenCandidate {
  token: string;
  probability: number;
}

/**
 * Illustrative next-token candidates for the classic completion prompt.
 * NOT real model output — used to demonstrate the selection step.
 */
export const SAMPLE_NEXT_TOKENS: NextTokenCandidate[] = [
  { token: " mat", probability: 0.65 },
  { token: " floor", probability: 0.15 },
  { token: " bed", probability: 0.1 },
  { token: " couch", probability: 0.05 },
  { token: " chair", probability: 0.03 },
  { token: " sofa", probability: 0.02 },
];

export const DEFAULT_PIPELINE_PROMPT = "The cat sat on the";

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

export const SAMPLE_PROMPT = "The cat sat on the";

export const SAMPLE_TOKENS = [
  { token: "The", id: 464 },
  { token: " cat", id: 1288 },
  { token: " sat", id: 1827 },
  { token: " on", id: 307 },
  { token: " the", id: 262 },
];

export const SAMPLE_EMBEDDINGS = SAMPLE_TOKENS.map((t) => ({
  id: t.id,
  vector: Array.from({ length: 16 }, () => Math.random().toFixed(3)),
}));

export const SAMPLE_ATTENTION = [
  [0.8, 0.1, 0.05, 0.03, 0.02],
  [0.6, 0.2, 0.1, 0.05, 0.05],
  [0.3, 0.4, 0.2, 0.05, 0.05],
  [0.2, 0.5, 0.2, 0.05, 0.05],
  [0.1, 0.3, 0.4, 0.1, 0.1],
];

export const SAMPLE_PROBABILITIES = [
  { token: "mat", id: 3816, probability: 0.65 },
  { token: "floor", id: 3642, probability: 0.15 },
  { token: "bed", id: 2301, probability: 0.10 },
  { token: "couch", id: 7623, probability: 0.05 },
  { token: "chair", id: 4923, probability: 0.03 },
  { token: "sofa", id: 8456, probability: 0.02 },
];
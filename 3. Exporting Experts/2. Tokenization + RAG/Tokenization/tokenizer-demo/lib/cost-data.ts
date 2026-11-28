export interface ModelPricing {
  name: string;
  inputPricePer1M: number;
  outputPricePer1M: number;
  contextWindow: number;
}

export const MODEL_PRICING: ModelPricing[] = [
  {
    name: "GPT-4o",
    inputPricePer1M: 2.50,
    outputPricePer1M: 10.00,
    contextWindow: 128000,
  },
  {
    name: "GPT-4o-mini",
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.60,
    contextWindow: 128000,
  },
  {
    name: "GPT-4 Turbo",
    inputPricePer1M: 10.00,
    outputPricePer1M: 30.00,
    contextWindow: 128000,
  },
  {
    name: "GPT-3.5 Turbo",
    inputPricePer1M: 0.50,
    outputPricePer1M: 1.50,
    contextWindow: 16385,
  },
  {
    name: "GPT-4 (Legacy)",
    inputPricePer1M: 30.00,
    outputPricePer1M: 60.00,
    contextWindow: 8192,
  },
];

export function calculateCost(
  inputTokens: number,
  outputTokens: number,
  model: ModelPricing
): number {
  const inputCost = (inputTokens / 1000000) * model.inputPricePer1M;
  const outputCost = (outputTokens / 1000000) * model.outputPricePer1M;
  return inputCost + outputCost;
}
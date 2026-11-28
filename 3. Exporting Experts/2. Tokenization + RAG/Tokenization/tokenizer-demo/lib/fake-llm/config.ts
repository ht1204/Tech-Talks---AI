import { MODEL_PRICING } from "@/lib/cost-data";
import { ENCODINGS, type TokenizerType } from "@/lib/tokenizer";
import type { ConfigPreset, FakeLlmConfig } from "@/lib/fake-llm/types";

export const DEFAULT_CONFIG: FakeLlmConfig = {
  encoding: "cl100k_base",
  vocabBudget: ENCODINGS.cl100k_base.usableVocabSize,
  model: MODEL_PRICING[1], // GPT-4o-mini
  temperature: 0.7,
  maxTokens: 60,
  showFormatOverhead: true,
  userName: "",
};

export const CONFIG_PRESETS: ConfigPreset[] = [
  {
    name: "GPT-4o (modern)",
    description: "o200k encoding, full vocabulary, GPT-4o-mini pricing",
    encoding: "o200k_base",
    vocabFraction: 1,
    modelName: "GPT-4o-mini",
  },
  {
    name: "GPT-4 (previous gen)",
    description: "cl100k encoding, full vocabulary",
    encoding: "cl100k_base",
    vocabFraction: 1,
    modelName: "GPT-4o-mini",
  },
  {
    name: "GPT-2 (legacy)",
    description: "r50k encoding, full vocabulary, completion-style format",
    encoding: "gpt2",
    vocabFraction: 1,
    modelName: "GPT-3.5 Turbo",
  },
  {
    name: "Small vocab (10K)",
    description: "cl100k encoding but only 10,000 merges kept — words fragment",
    encoding: "cl100k_base",
    vocabFraction: 10000 / ENCODINGS.cl100k_base.usableVocabSize,
    modelName: "GPT-4o-mini",
  },
  {
    name: "Tiny vocab (1K)",
    description: "only 1,000 merges kept — heavy fragmentation, sky-high costs",
    encoding: "cl100k_base",
    vocabFraction: 1000 / ENCODINGS.cl100k_base.usableVocabSize,
    modelName: "GPT-4o-mini",
  },
  {
    name: "Byte-level (256)",
    description: "the naive character lookup — every byte is a token",
    encoding: "cl100k_base",
    vocabFraction: 256 / ENCODINGS.cl100k_base.usableVocabSize,
    modelName: "GPT-4o-mini",
  },
];

export function budgetForPreset(preset: ConfigPreset): number {
  const full = ENCODINGS[preset.encoding].usableVocabSize;
  return Math.max(256, Math.round(full * preset.vocabFraction));
}

export function resolveModel(name: string) {
  return MODEL_PRICING.find((m) => m.name === name) ?? MODEL_PRICING[1];
}

/** Interesting budget steps for the slider, clamped to the encoding's real size. */
export function budgetSteps(encoding: TokenizerType): number[] {
  const full = ENCODINGS[encoding].usableVocabSize;
  const steps = [256, 512, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 200000];
  const unique = steps.filter((s) => s < full);
  unique.push(full);
  return unique;
}

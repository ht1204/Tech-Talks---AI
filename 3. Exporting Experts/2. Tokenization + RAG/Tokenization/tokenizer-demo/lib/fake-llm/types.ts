import type { TokenizerType } from "@/lib/tokenizer";
import type { ModelPricing } from "@/lib/cost-data";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: number;
  role: ChatRole;
  content: string;
  /** Which rule produced the assistant reply (displayed for transparency). */
  intent?: string;
}

export interface FakeLlmConfig {
  encoding: TokenizerType;
  /** Vocabulary budget: token ids >= budget are re-split into fragments. */
  vocabBudget: number;
  model: ModelPricing;
  /** 0 = always pick the first canned reply; higher = more variety (simulated). */
  temperature: number;
  maxTokens: number;
  showFormatOverhead: boolean;
  userName: string;
}

export interface ConfigPreset {
  name: string;
  description: string;
  encoding: TokenizerType;
  /** Fraction of the encoding's usable vocab kept (1 = full). */
  vocabFraction: number;
  modelName: string;
}

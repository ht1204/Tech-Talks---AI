import { ENCODINGS, type TokenizerType } from "@/lib/tokenizer";
import {
  encodeWithVocabBudget,
  type BudgetTokenInfo,
} from "@/lib/fake-llm/vocab-budget";
import type { ChatRole } from "@/lib/fake-llm/types";

export type SegmentKind = "special" | "role" | "newline" | "content" | "text";

export interface PromptTokenInfo extends BudgetTokenInfo {
  kind: SegmentKind;
}

export interface PromptBreakdown {
  tokens: PromptTokenInfo[];
  totalTokens: number;
  contentTokens: number;
  formatOverhead: number;
}

interface SimpleMessage {
  role: ChatRole;
  content: string;
}

/**
 * Build the prompt the model actually receives, including the hidden
 * per-message wrapper tokens.
 *
 * - cl100k / o200k use a ChatML-style template:
 *     <|im_start|>role\ncontent<|im_end|>\n ... <|im_start|>assistant\n
 * - GPT-2 has no chat template — we emulate what developers did back then
 *   with plain completion-style text ("\n\nUser: ... \n\nAssistant:").
 *   Those wrapper WORDS also cost tokens!
 *
 * Special tokens are structural and always reserved (ids above the vocab
 * budget are fine for them); role names, newlines and message content go
 * through the budget-constrained tokenizer like any other text.
 */
export function buildPromptBreakdown(
  messages: SimpleMessage[],
  encoding: TokenizerType,
  budget: number,
  includeFormat: boolean
): PromptBreakdown {
  const enc = ENCODINGS[encoding];
  const tokens: PromptTokenInfo[] = [];
  const isChatStyle = encoding !== "gpt2";

  const pushSpecial = (text: string) => {
    if (!includeFormat) return;
    // Special tokens encode only with allowedSpecial; ids are at the top of
    // the vocab but always reserved — exactly like real small models do.
    const ids = enc.encode(text, { allowedSpecial: "all" });
    for (const id of ids) {
      tokens.push({
        token: text,
        id,
        byteLength: new TextEncoder().encode(text).length,
        tone: "normal",
        kind: "special",
      });
    }
  };

  const pushBudgeted = (text: string, kind: SegmentKind) => {
    for (const t of encodeWithVocabBudget(text, encoding, budget)) {
      tokens.push({ ...t, kind });
    }
  };

  for (const message of messages) {
    if (isChatStyle) {
      pushSpecial("<|im_start|>");
      pushBudgeted(message.role, "role");
      pushBudgeted("\n", "newline");
      pushBudgeted(message.content, "content");
      pushSpecial("<|im_end|>");
      pushBudgeted("\n", "newline");
    } else {
      pushBudgeted("\n\n", "newline");
      pushBudgeted(message.role === "user" ? "User: " : "Assistant: ", "role");
      pushBudgeted(message.content, "content");
    }
  }

  if (isChatStyle) {
    pushSpecial("<|im_start|>");
    pushBudgeted("assistant", "role");
    pushBudgeted("\n", "newline");
  } else {
    pushBudgeted("\n\nAssistant: ", "role");
  }

  const contentTokens = tokens.filter((t) => t.kind === "content").length;

  return {
    tokens,
    totalTokens: tokens.length,
    contentTokens,
    formatOverhead: tokens.length - contentTokens,
  };
}

/**
 * Keep only the newest messages that fit into the context window.
 * Oldest messages are dropped first — this is how real APIs "forget".
 */
export function fitMessagesToContext(
  messages: SimpleMessage[],
  encoding: TokenizerType,
  budget: number,
  contextWindow: number,
  includeFormat: boolean
): { kept: SimpleMessage[]; forgotten: SimpleMessage[]; promptTokens: number } {
  const breakdown = buildPromptBreakdown(messages, encoding, budget, includeFormat);
  if (breakdown.totalTokens <= contextWindow || messages.length === 0) {
    return { kept: messages, forgotten: [], promptTokens: breakdown.totalTokens };
  }
  // Drop the oldest message and retry.
  const rest = messages.slice(1);
  const result = fitMessagesToContext(rest, encoding, budget, contextWindow, includeFormat);
  return {
    kept: result.kept,
    forgotten: [...messages.slice(0, 1), ...result.forgotten],
    promptTokens: result.promptTokens,
  };
}

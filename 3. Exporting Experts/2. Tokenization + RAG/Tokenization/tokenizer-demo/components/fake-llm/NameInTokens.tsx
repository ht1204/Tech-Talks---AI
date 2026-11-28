"use client";

import TokenChip from "@/components/TokenChip";
import { encodeWithVocabBudget } from "@/lib/fake-llm/vocab-budget";
import { ENCODINGS, type TokenizerType } from "@/lib/tokenizer";

export interface NameInTokensProps {
  name: string;
  encoding: TokenizerType;
  budget: number;
}

export default function NameInTokens({ name, encoding, budget }: NameInTokensProps) {
  const trimmed = name.trim();
  const full = ENCODINGS[encoding].usableVocabSize;
  const fullTokens = encodeWithVocabBudget(trimmed, encoding, full);
  const budgetTokens = encodeWithVocabBudget(trimmed, encoding, budget);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Your Name in Tokens</h2>
      {!trimmed ? (
        <p className="text-sm text-gray-500">
          Type your name in the configuration panel — names are personal tokenization
          stories: they often shatter into pieces.
        </p>
      ) : (
        <>
          <div className="mb-4">
            <p className="text-xs text-gray-400 mb-1.5">
              Full vocabulary ({fullTokens.length} tokens)
            </p>
            <div className="flex flex-wrap gap-0.5">
              {fullTokens.map((token, index) => (
                <TokenChip key={`full-${index}`} {...token} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1.5">
              Your budget ({budgetTokens.length} tokens)
            </p>
            <div className="flex flex-wrap gap-0.5">
              {budgetTokens.map((token, index) => (
                <TokenChip key={`budget-${index}`} {...token} />
              ))}
            </div>
          </div>
          {budgetTokens.length > fullTokens.length && (
            <p className="text-xs text-gray-500 mt-3">
              Your name costs{" "}
              <span className="text-amber-400">
                {budgetTokens.length - fullTokens.length} extra tokens
              </span>{" "}
              under this budget. Now imagine every user&apos;s name, in every
              request.
            </p>
          )}
        </>
      )}
    </div>
  );
}

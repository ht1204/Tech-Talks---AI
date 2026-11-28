"use client";

import TokenChip from "@/components/TokenChip";
import type { PromptBreakdown } from "@/lib/fake-llm/chat-format";
import { formatVocab } from "@/lib/fake-llm/format";

export interface PromptBreakdownPanelProps {
  breakdown: PromptBreakdown;
  includeFormat: boolean;
  isGpt2: boolean;
}

const MAX_SHOWN = 80;

export default function PromptBreakdownPanel({
  breakdown,
  includeFormat,
  isGpt2,
}: PromptBreakdownPanelProps) {
  const shown = breakdown.tokens.slice(-MAX_SHOWN);
  const hiddenCount = Math.max(0, breakdown.tokens.length - MAX_SHOWN);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="text-lg font-semibold text-white">
          What the Model Actually Receives
        </h2>
        <span className="text-xs font-mono text-gray-500">
          {formatVocab(breakdown.totalTokens)} tokens
        </span>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        {isGpt2
          ? "GPT-2 has no chat template — the wrapper words (User:, Assistant:) are plain text and cost tokens too."
          : "Chat format wraps every message in hidden special tokens. They count toward context and cost."}{" "}
        {includeFormat ? "" : "Format tokens are currently EXCLUDED from your counts."}
      </p>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-gray-800 rounded p-2 text-center">
          <div className="text-lg font-bold text-blue-400">
            {formatVocab(breakdown.totalTokens)}
          </div>
          <div className="text-[11px] text-gray-400">prompt tokens</div>
        </div>
        <div className="bg-gray-800 rounded p-2 text-center">
          <div className="text-lg font-bold text-purple-400">
            {formatVocab(breakdown.contentTokens)}
          </div>
          <div className="text-[11px] text-gray-400">your words</div>
        </div>
        <div className="bg-gray-800 rounded p-2 text-center">
          <div className="text-lg font-bold text-amber-400">
            {formatVocab(breakdown.formatOverhead)}
          </div>
          <div className="text-[11px] text-gray-400">format overhead</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-0.5 min-h-[2rem]">
        {hiddenCount > 0 && (
          <span className="text-xs text-gray-500 self-center mr-2 font-mono">
            … {formatVocab(hiddenCount)} earlier tokens
          </span>
        )}
        {shown.map((token, index) =>
          token.kind === "special" ? (
            <span
              key={`sp-${index}`}
              className="inline-flex items-center m-1 px-2 py-1.5 rounded-md border-2 border-blue-500 bg-blue-500/20 text-blue-300 text-xs font-mono"
              title="Hidden format token (special)"
            >
              {token.token}
            </span>
          ) : (
            <TokenChip key={`tk-${index}`} {...token} />
          )
        )}
      </div>
      <p className="text-xs text-gray-600 mt-3">
        <span className="text-blue-400">Blue-bordered</span> chips are hidden format
        tokens — you never type them, but you pay for them. Amber SPLIT and red BYTE
        chips appear when your budget is too small.
      </p>
    </div>
  );
}

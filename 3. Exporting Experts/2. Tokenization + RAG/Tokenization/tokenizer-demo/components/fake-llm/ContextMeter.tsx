"use client";

import { formatUsd, formatVocab } from "@/lib/fake-llm/format";

export interface ContextMeterProps {
  promptTokens: number;
  contextWindow: number;
  formatOverhead: number;
  forgotten: string[];
  runningCost: number;
  messageCount: number;
}

export default function ContextMeter({
  promptTokens,
  contextWindow,
  formatOverhead,
  forgotten,
  runningCost,
  messageCount,
}: ContextMeterProps) {
  const usage = contextWindow > 0 ? (promptTokens / contextWindow) * 100 : 0;
  const barColor =
    usage > 100 ? "bg-red-600" : usage > 70 ? "bg-amber-500" : "bg-blue-600";

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Context Window</h2>
      <p className="text-xs text-gray-500 mb-4">
        What the model can &quot;see&quot; right now. When it fills, the oldest
        messages are forgotten — exactly like a real LLM.
      </p>

      <div className="flex justify-between text-sm mb-2">
        <span className="text-gray-400">
          {formatVocab(promptTokens)} / {formatVocab(contextWindow)} tokens
        </span>
        <span className={usage > 70 ? "text-amber-400" : "text-gray-300"}>
          {usage.toFixed(1)}%
        </span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-4 overflow-hidden mb-3">
        <div
          className={`h-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.min(usage, 100)}%` }}
        />
      </div>

      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-500">Hidden format tokens included</span>
          <span className="font-mono text-gray-400">
            {formatVocab(formatOverhead)} (
            {promptTokens > 0 ? ((formatOverhead / promptTokens) * 100).toFixed(0) : 0}%)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Messages remembered</span>
          <span className="font-mono text-gray-400">{messageCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Running bill (this conversation)</span>
          <span className="font-mono text-green-400">{formatUsd(runningCost)}</span>
        </div>
      </div>

      {forgotten.length > 0 && (
        <div className="mt-4 bg-red-950/40 border border-red-900 rounded-lg p-3">
          <p className="text-xs text-red-300 font-semibold mb-1">
            ⚠ The model just forgot {forgotten.length}{" "}
            {forgotten.length === 1 ? "message" : "messages"}:
          </p>
          <ul className="text-xs text-red-400/80 space-y-0.5">
            {forgotten.slice(0, 3).map((content, i) => (
              <li key={i} className="truncate font-mono">
                &quot;{content.slice(0, 50)}
                {content.length > 50 ? "…" : ""}&quot;
              </li>
            ))}
            {forgotten.length > 3 && <li>… and {forgotten.length - 3} more</li>}
          </ul>
          <p className="text-[11px] text-red-400/60 mt-2">
            Context overflow drops the oldest messages first. A small vocabulary
            fills the window much faster.
          </p>
        </div>
      )}
    </div>
  );
}

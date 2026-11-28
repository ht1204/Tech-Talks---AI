"use client";

import { formatUsd } from "@/lib/fake-llm/format";

export interface UserMessageStats {
  content: string;
  tokens: number;
  fullTokens: number;
  chars: number;
  extraFragments: number;
  cost: number;
  multiplier: number;
}

export interface MessageStatsProps {
  stats: UserMessageStats | null;
}

export default function MessageStats({ stats }: MessageStatsProps) {
  if (!stats) {
    return (
      <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
        <h2 className="text-lg font-semibold text-white mb-2">Last Message</h2>
        <p className="text-sm text-gray-500">
          Send a message in the chat to see its token statistics here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Last Message</h2>
      <p className="text-xs text-gray-500 mb-4 truncate font-mono">
        &quot;{stats.content.slice(0, 60)}
        {stats.content.length > 60 ? "…" : ""}&quot;
      </p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-purple-400">{stats.tokens}</div>
          <div className="text-xs text-gray-400">tokens (your config)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">{stats.fullTokens}</div>
          <div className="text-xs text-gray-400">tokens (full vocab)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-green-400">{stats.chars}</div>
          <div className="text-xs text-gray-400">characters</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-amber-400">
            +{stats.extraFragments}
          </div>
          <div className="text-xs text-gray-400">fragment tokens</div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Input cost</span>
          <span className="font-mono text-green-400">{formatUsd(stats.cost)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Chars / token</span>
          <span className="font-mono text-gray-300">
            {stats.tokens > 0 ? (stats.chars / stats.tokens).toFixed(2) : "—"}
          </span>
        </div>
        {stats.multiplier > 1.05 && (
          <div className="flex justify-between">
            <span className="text-gray-400">Fragmentation penalty</span>
            <span className="font-mono text-red-400">×{stats.multiplier.toFixed(1)}</span>
          </div>
        )}
      </div>

      {stats.multiplier > 1.05 && (
        <p className="text-xs text-gray-500 mt-3">
          With your vocabulary budget, this message costs{" "}
          <span className="text-red-400">×{stats.multiplier.toFixed(1)}</span> more
          tokens than the same text under the full vocabulary. Multiply by every
          message and every user.
        </p>
      )}
    </div>
  );
}

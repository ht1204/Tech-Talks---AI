"use client";

import { useState } from "react";
import { ENCODINGS, decodeTokenTextIsolated, type TokenizerType } from "@/lib/tokenizer";
import { formatVocab } from "@/lib/fake-llm/format";

const WINDOW = 24;

export interface VocabPeekProps {
  encoding: TokenizerType;
  budget: number;
}

export default function VocabPeek({ encoding, budget }: VocabPeekProps) {
  const usable = ENCODINGS[encoding].usableVocabSize;
  const [start, setStart] = useState(() => Math.min(900, Math.max(0, usable - WINDOW)));

  const clampedStart = Math.max(0, Math.min(start, usable - WINDOW));
  const ids = Array.from({ length: WINDOW }, (_, i) => clampedStart + i);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Peek Inside the Vocabulary</h2>
      <p className="text-xs text-gray-500 mb-4">
        {formatVocab(usable)} entries. Early ids are single bytes/characters; later
        ids are longer merges ordered by rank. Green = inside your budget.
      </p>

      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => setStart(Math.max(0, clampedStart - WINDOW))}
          disabled={clampedStart === 0}
          className="px-2.5 py-1 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40"
          aria-label="Previous 24 tokens"
        >
          ←
        </button>
        <input
          type="number"
          min={0}
          max={usable - 1}
          value={clampedStart}
          onChange={(e) => setStart(Number(e.target.value) || 0)}
          className="w-24 bg-gray-800 border border-gray-700 text-white rounded-lg px-2 py-1 text-sm font-mono"
          aria-label="Token id to start browsing from"
        />
        <button
          onClick={() => setStart(Math.min(usable - WINDOW, clampedStart + WINDOW))}
          disabled={clampedStart >= usable - WINDOW}
          className="px-2.5 py-1 text-sm bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40"
          aria-label="Next 24 tokens"
        >
          →
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-1.5">
        {ids.map((id) => {
          const text = decodeTokenTextIsolated(id, encoding);
          const inBudget = id < budget;
          return (
            <div
              key={id}
              className={`flex items-center gap-2 px-2 py-1 rounded border font-mono text-xs ${
                inBudget
                  ? "bg-green-950/30 border-green-900"
                  : "bg-gray-800/50 border-gray-700 opacity-60"
              }`}
              title={`Token id ${id}${inBudget ? " (inside budget)" : " (dropped by budget)"}`}
            >
              <span className="text-gray-500 w-14 text-right shrink-0">{id}</span>
              <span
                className={`truncate ${inBudget ? "text-green-400" : "text-gray-400"}`}
              >
                {text === "" ? "(empty)" : `"${text}"`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

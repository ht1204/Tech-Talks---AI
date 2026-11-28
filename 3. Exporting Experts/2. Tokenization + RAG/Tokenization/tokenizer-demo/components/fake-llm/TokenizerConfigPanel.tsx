"use client";

import TokenizerSelector from "@/components/TokenizerSelector";
import { ENCODINGS, type TokenizerType } from "@/lib/tokenizer";
import { MODEL_PRICING } from "@/lib/cost-data";
import {
  CONFIG_PRESETS,
  budgetForPreset,
  budgetSteps,
  resolveModel,
} from "@/lib/fake-llm/config";
import { budgetStats } from "@/lib/fake-llm/vocab-budget";
import { embeddingTableBytes, formatBytes, formatVocab } from "@/lib/fake-llm/format";
import type { FakeLlmConfig } from "@/lib/fake-llm/types";

export interface TokenizerConfigPanelProps {
  config: FakeLlmConfig;
  onChange: (patch: Partial<FakeLlmConfig>) => void;
}

export default function TokenizerConfigPanel({ config, onChange }: TokenizerConfigPanelProps) {
  const enc = ENCODINGS[config.encoding];
  const steps = budgetSteps(config.encoding);
  const stats = budgetStats(config.encoding, config.vocabBudget);
  const stepIndex = Math.max(
    0,
    steps.findIndex((s) => s >= config.vocabBudget)
  );
  const atFull = config.vocabBudget >= enc.usableVocabSize;

  const applyPreset = (index: number) => {
    const preset = CONFIG_PRESETS[index];
    onChange({
      encoding: preset.encoding,
      vocabBudget: budgetForPreset(preset),
      model: resolveModel(preset.modelName),
    });
  };

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white mb-1">Tokenizer Configuration</h2>
        <p className="text-xs text-gray-500">
          You are the engineer. Configure the tokenizer this fake LLM runs on — every
          number in the chat updates live.
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-300 mb-2">Presets</h3>
        <div className="flex flex-wrap gap-2">
          {CONFIG_PRESETS.map((preset, index) => {
            const active =
              config.encoding === preset.encoding &&
              budgetForPreset(preset) === config.vocabBudget;
            return (
              <button
                key={preset.name}
                onClick={() => applyPreset(index)}
                title={preset.description}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                  active
                    ? "bg-blue-600 border-blue-500 text-white"
                    : "bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700"
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      <TokenizerSelector
        value={config.encoding}
        onChange={(encoding: TokenizerType) =>
          onChange({
            encoding,
            vocabBudget: Math.min(
              config.vocabBudget,
              ENCODINGS[encoding].usableVocabSize
            ),
          })
        }
      />

      <div>
        <div className="flex justify-between items-baseline mb-2">
          <h3 className="text-sm font-medium text-gray-300">Vocabulary Budget</h3>
          <span className="text-sm font-mono text-purple-400">
            {formatVocab(stats.budget)} / {formatVocab(stats.full)}
          </span>
        </div>
        <input
          id="vocab-budget"
          type="range"
          min={0}
          max={steps.length - 1}
          step={1}
          value={stepIndex}
          onChange={(e) => onChange({ vocabBudget: steps[Number(e.target.value)] })}
          className="w-full"
          aria-label="Vocabulary budget"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>256 (byte-level)</span>
          <span>{atFull ? "full vocabulary" : `${stats.keptPct.toFixed(1)}% kept`}</span>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Token ids are ordered by merge rank: shrinking the budget keeps only the
          earliest merges, so words shatter into fragments (
          <span className="text-amber-400">SPLIT</span>) and raw bytes (
          <span className="text-red-400">BYTE</span>).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-800 rounded p-3">
          <div className="text-xs text-gray-400">Merges dropped</div>
          <div className="text-lg font-bold text-amber-400">
            {formatVocab(stats.dropped)}
          </div>
        </div>
        <div className="bg-gray-800 rounded p-3">
          <div className="text-xs text-gray-400">Embedding table</div>
          <div className="text-lg font-bold text-green-400">
            {formatBytes(embeddingTableBytes(stats.budget))}
          </div>
          <div className="text-[10px] text-gray-500">
            {formatVocab(stats.budget)} rows × 1536 dims × 2B
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-500 -mt-3">
        The trade-off: a bigger vocabulary means a bigger embedding table (one row per
        token) but fewer tokens per sentence — cheaper prompts, faster generation.
      </p>

      <div>
        <label
          htmlFor="llm-model-select"
          className="block text-sm font-medium text-gray-300 mb-2"
        >
          Model (pricing)
        </label>
        <select
          id="llm-model-select"
          value={config.model.name}
          onChange={(e) => onChange({ model: resolveModel(e.target.value) })}
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2"
        >
          {MODEL_PRICING.map((model) => (
            <option key={model.name} value={model.name}>
              {model.name} — ${model.inputPricePer1M}/1M in, ${model.outputPricePer1M}/1M
              out
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="llm-temperature"
          className="flex justify-between text-sm font-medium text-gray-300 mb-2"
        >
          <span>Temperature</span>
          <span className="font-mono text-blue-400">{config.temperature.toFixed(2)}</span>
        </label>
        <input
          id="llm-temperature"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={config.temperature}
          onChange={(e) => onChange({ temperature: Number(e.target.value) })}
          className="w-full"
        />
        <p className="text-xs text-gray-500 mt-1">
          Simulated: 0 always picks the first canned reply, higher values add variety.
        </p>
      </div>

      <div>
        <label
          htmlFor="llm-max-tokens"
          className="flex justify-between text-sm font-medium text-gray-300 mb-2"
        >
          <span>max_tokens</span>
          <span className="font-mono text-blue-400">{config.maxTokens}</span>
        </label>
        <input
          id="llm-max-tokens"
          type="range"
          min={20}
          max={150}
          step={5}
          value={config.maxTokens}
          onChange={(e) => onChange({ maxTokens: Number(e.target.value) })}
          className="w-full"
        />
        <p className="text-xs text-gray-500 mt-1">
          Replies are cut off at this many tokens — just like a real API. Shrink the
          vocabulary and watch replies get truncated sooner.
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <label
            htmlFor="llm-format-tokens"
            className="text-sm font-medium text-gray-300"
          >
            Hidden format tokens
          </label>
          <p className="text-xs text-gray-500">
            Count the per-message wrapper tokens in context &amp; cost
          </p>
        </div>
        <button
          id="llm-format-tokens"
          role="switch"
          aria-checked={config.showFormatOverhead}
          onClick={() => onChange({ showFormatOverhead: !config.showFormatOverhead })}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            config.showFormatOverhead ? "bg-blue-600" : "bg-gray-700"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
              config.showFormatOverhead ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>

      <div>
        <label htmlFor="llm-user-name" className="block text-sm font-medium text-gray-300 mb-2">
          Your name
        </label>
        <input
          id="llm-user-name"
          type="text"
          value={config.userName}
          onChange={(e) => onChange({ userName: e.target.value.slice(0, 30) })}
          placeholder="e.g. Hector"
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 placeholder-gray-500"
        />
        <p className="text-xs text-gray-500 mt-1">
          The fake LLM will greet you by name — and show you how your name tokenizes.
        </p>
      </div>
    </div>
  );
}

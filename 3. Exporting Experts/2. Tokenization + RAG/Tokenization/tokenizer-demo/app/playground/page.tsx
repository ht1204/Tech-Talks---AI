"use client";

import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { MODEL_PRICING, calculateCost, ModelPricing } from "@/lib/cost-data";
import { MULTILINGUAL_EXAMPLES } from "@/lib/examples";
import { getCharCount, getTokenCount } from "@/lib/tokenizer";
import TokenizerSelector, { type TokenizerType } from "@/components/TokenizerSelector";

type TokenSource = "text" | "manual";

export default function PlaygroundPage() {
  const [text, setText] = useState("");
  const [tokenizer, setTokenizer] = useState<TokenizerType>("cl100k_base");
  const [tokenSource, setTokenSource] = useState<TokenSource>("text");
  const [manualTokens, setManualTokens] = useState(500);
  const [outputTokens, setOutputTokens] = useState(100);
  const [selectedModel, setSelectedModel] = useState<ModelPricing>(MODEL_PRICING[1]);

  // Text tokens are always derived — no state syncing in event handlers.
  const textTokens = useMemo(
    () => (text.trim() ? getTokenCount(text, tokenizer) : 0),
    [text, tokenizer]
  );

  const inputTokens = tokenSource === "text" ? textTokens : manualTokens;
  const sliderMax = Math.min(selectedModel.contextWindow, 128000);

  const totalCost = calculateCost(inputTokens, outputTokens, selectedModel);
  const inputCost = (inputTokens / 1000000) * selectedModel.inputPricePer1M;
  const outputCost = (outputTokens / 1000000) * selectedModel.outputPricePer1M;
  const contextUsage = (inputTokens / selectedModel.contextWindow) * 100;

  const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

  const languageData = useMemo(
    () =>
      MULTILINGUAL_EXAMPLES.map((item) => ({
        language: item.language,
        tokens: getTokenCount(item.text, tokenizer),
      })),
    [tokenizer]
  );

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Playground</h1>
          <p className="text-xl text-gray-400">
            Token statistics, cost calculator, and language comparisons
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-white">Token Counter</h2>
                  <div
                    className="inline-flex rounded-lg border border-gray-700 mt-3"
                    role="group"
                    aria-label="Input token source"
                  >
                    <button
                      className={`px-3 py-1.5 text-sm rounded-l-lg transition-colors ${
                        tokenSource === "text"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                      }`}
                      onClick={() => setTokenSource("text")}
                    >
                      From text
                    </button>
                    <button
                      className={`px-3 py-1.5 text-sm rounded-r-lg transition-colors ${
                        tokenSource === "manual"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                      }`}
                      onClick={() => setTokenSource("manual")}
                    >
                      Manual
                    </button>
                  </div>
                </div>
                <div className="sm:w-56">
                  <TokenizerSelector value={tokenizer} onChange={setTokenizer} />
                </div>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full h-32 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:opacity-50"
                placeholder="Paste your text here to count tokens..."
                disabled={tokenSource === "manual"}
              />
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div className="bg-gray-800 rounded p-4 text-center">
                  <div className="text-3xl font-bold text-blue-400">{getCharCount(text)}</div>
                  <div className="text-sm text-gray-400">Characters</div>
                </div>
                <div className="bg-gray-800 rounded p-4 text-center">
                  <div className="text-3xl font-bold text-purple-400">{inputTokens}</div>
                  <div className="text-sm text-gray-400">Tokens</div>
                </div>
                <div className="bg-gray-800 rounded p-4 text-center">
                  <div className="text-3xl font-bold text-green-400">
                    {inputTokens > 0 ? (getCharCount(text) / inputTokens).toFixed(2) : "0.00"}
                  </div>
                  <div className="text-sm text-gray-400">Ratio</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Cost Calculator</h2>
              <div className="space-y-4">
                <div>
                  <label htmlFor="model-select" className="block text-sm font-medium text-gray-300 mb-2">
                    Model:
                  </label>
                  <select
                    id="model-select"
                    value={selectedModel.name}
                    onChange={(e) => {
                      const model = MODEL_PRICING.find((m) => m.name === e.target.value);
                      if (model) setSelectedModel(model);
                    }}
                    className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2"
                  >
                    {MODEL_PRICING.map((model) => (
                      <option key={model.name} value={model.name}>
                        {model.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="input-tokens" className="block text-sm font-medium text-gray-300 mb-2">
                    Input Tokens: {inputTokens.toLocaleString("en-US")}
                    {tokenSource === "text" && (
                      <span className="text-gray-500 text-xs"> (derived from your text)</span>
                    )}
                  </label>
                  <input
                    id="input-tokens"
                    type="range"
                    min="0"
                    max={sliderMax}
                    step="10"
                    value={inputTokens}
                    onChange={(e) => {
                      setTokenSource("manual");
                      setManualTokens(Number(e.target.value));
                    }}
                    className="w-full"
                  />
                </div>

                <div>
                  <label htmlFor="output-tokens" className="block text-sm font-medium text-gray-300 mb-2">
                    Output Tokens: {outputTokens.toLocaleString("en-US")}
                  </label>
                  <input
                    id="output-tokens"
                    type="range"
                    min="0"
                    max="5000"
                    value={outputTokens}
                    onChange={(e) => setOutputTokens(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="bg-gray-800 rounded-lg p-4 mt-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-sm text-gray-400">Input Cost</div>
                      <div className="text-xl font-bold text-blue-400">
                        ${inputCost.toFixed(4)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-gray-400">Output Cost</div>
                      <div className="text-xl font-bold text-purple-400">
                        ${outputCost.toFixed(4)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-gray-400">Total</div>
                      <div className="text-xl font-bold text-green-400">
                        ${totalCost.toFixed(4)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Context Window Usage</h2>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">
                    Using {inputTokens.toLocaleString("en-US")} of{" "}
                    {selectedModel.contextWindow.toLocaleString("en-US")} tokens
                  </span>
                  <span className="text-gray-300">{contextUsage.toFixed(2)}%</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-4 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      contextUsage > 100 ? "bg-red-600" : contextUsage > 70 ? "bg-amber-500" : "bg-blue-600"
                    }`}
                    style={{ width: `${Math.min(contextUsage, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Model context window determines how much text the model can process at once
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Language Comparison</h2>
              <p className="text-gray-400 mb-4">
                Same message &quot;Hello, how are you today?&quot; across different languages:
              </p>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={languageData}>
                    <XAxis
                      dataKey="language"
                      tick={{ fill: "#9ca3af", fontSize: 12 }}
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis tick={{ fill: "#9ca3af" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                      }}
                      itemStyle={{ color: "#9ca3af" }}
                    />
                    <Bar dataKey="tokens">
                      {languageData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                Notice how some languages (like Chinese) use significantly more tokens for the
                same meaning
              </p>
            </div>

            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Model Pricing Comparison</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-gray-800">
                      <th className="pb-3 text-gray-400">Model</th>
                      <th className="pb-3 text-gray-400">Input</th>
                      <th className="pb-3 text-gray-400">Output</th>
                      <th className="pb-3 text-gray-400">Context</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MODEL_PRICING.map((model) => (
                      <tr
                        key={model.name}
                        className={`border-b border-gray-800 cursor-pointer hover:bg-gray-800/50 ${
                          model.name === selectedModel.name ? "bg-gray-800/50" : ""
                        }`}
                        role="button"
                        tabIndex={0}
                        aria-pressed={model.name === selectedModel.name}
                        onClick={() => setSelectedModel(model)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedModel(model);
                          }
                        }}
                      >
                        <td className="py-3 font-medium text-white">{model.name}</td>
                        <td className="py-3 text-blue-400">${model.inputPricePer1M}/1M</td>
                        <td className="py-3 text-purple-400">${model.outputPricePer1M}/1M</td>
                        <td className="py-3 text-green-400">
                          {model.contextWindow.toLocaleString("en-US")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

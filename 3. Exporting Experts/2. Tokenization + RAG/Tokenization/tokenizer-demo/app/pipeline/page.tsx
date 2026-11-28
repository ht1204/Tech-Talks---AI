"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import Link from "next/link";
import TokenChip from "@/components/TokenChip";
import TokenizerSelector, { type TokenizerType } from "@/components/TokenizerSelector";
import {
  PIPELINE_STEPS,
  SAMPLE_NEXT_TOKENS,
  DEFAULT_PIPELINE_PROMPT,
  mockEmbeddingValue,
  mockAttentionMatrix,
  seededUnit,
} from "@/lib/mock-data";
import { tokenizeWithInfo, getCharCount, visualizeToken } from "@/lib/tokenizer";

const GENERATION_CAP = 12;
const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

export default function PipelinePage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generatedTokens, setGeneratedTokens] = useState<string[]>([]);
  const [userText, setUserText] = useState(DEFAULT_PIPELINE_PROMPT);
  const [tokenizer, setTokenizer] = useState<TokenizerType>("gpt2");

  const userTokens = useMemo(() => {
    return tokenizeWithInfo(userText, tokenizer);
  }, [userText, tokenizer]);

  const attention = useMemo(() => mockAttentionMatrix(userTokens), [userTokens]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && currentStep < PIPELINE_STEPS.length - 1) {
      interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= PIPELINE_STEPS.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentStep]);

  const handleNext = () => {
    if (currentStep < PIPELINE_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setGeneratedTokens([]);
  };

  const handleGenerate = () => {
    if (generatedTokens.length >= GENERATION_CAP) return;
    // Weighted sample over the illustrative candidates (deterministic per step count)
    const roll = seededUnit(generatedTokens.length + 1, 42);
    let cumulative = 0;
    let chosen = SAMPLE_NEXT_TOKENS[0].token;
    for (const candidate of SAMPLE_NEXT_TOKENS) {
      cumulative += candidate.probability;
      if (roll <= cumulative) {
        chosen = candidate.token;
        break;
      }
    }
    setGeneratedTokens([...generatedTokens, chosen]);
  };

  const handlePickCandidate = (token: string) => {
    if (generatedTokens.length >= GENERATION_CAP) return;
    setGeneratedTokens([...generatedTokens, token]);
  };

  const shownTokens = userTokens.slice(0, 8);

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Inference Pipeline</h1>
          <p className="text-xl text-gray-400">
            Step-by-step animation of how LLMs process prompts and generate responses
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-gray-900 rounded-lg border border-gray-800 p-6">
            <label htmlFor="pipeline-input" className="block text-sm font-medium text-gray-300 mb-2">
              Enter your text to tokenize:
            </label>
            <textarea
              id="pipeline-input"
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              className="w-full h-24 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Enter your text to see it processed through the inference pipeline..."
            />
            <p className="text-sm text-gray-400 mt-2">
              {userTokens.length} tokens • {getCharCount(userText)} characters •{" "}
              <span className="text-blue-400">
                {tokenizer === "gpt2" ? "GPT-2" : tokenizer === "cl100k_base" ? "GPT-4" : "GPT-4o"} encoding
              </span>
            </p>
          </div>

          <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
            <TokenizerSelector value={tokenizer} onChange={setTokenizer} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          {PIPELINE_STEPS.map((step, index) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0.5, scale: 0.95 }}
              animate={{
                opacity: index <= currentStep ? 1 : 0.3,
                scale: index === currentStep ? 1.05 : 0.95,
                borderColor: index <= currentStep ? "#3b82f6" : "#1f2937",
              }}
              whileHover={{ scale: index === currentStep ? 1.05 : 1.02 }}
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                index <= currentStep ? "bg-gray-800" : "bg-gray-900"
              }`}
              role="button"
              tabIndex={0}
              aria-pressed={index === currentStep}
              onClick={() => setCurrentStep(index)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setCurrentStep(index);
                }
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                    index <= currentStep ? "bg-blue-600" : "bg-gray-700"
                  }`}
                >
                  {index < currentStep ? "✓" : step.step}
                </div>
                <h3 className="font-semibold text-white">{step.name}</h3>
              </div>
              <p className="text-sm text-gray-400">{step.description}</p>
            </motion.div>
          ))}
        </div>

        <div className="bg-gray-900 rounded-lg border border-gray-800 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">
              {PIPELINE_STEPS[currentStep].name}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                {isPlaying ? "⏸ Pause" : "▶ Play"}
              </button>
              <button
                onClick={handlePrevious}
                disabled={currentStep === 0}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                ← Previous
              </button>
              <button
                onClick={handleNext}
                disabled={currentStep === PIPELINE_STEPS.length - 1}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                Next →
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Reset
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentStep === 0 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    The tokenizer splits the text into individual tokens:
                  </p>
                  {userTokens.length === 0 ? (
                    <p className="text-gray-500">Type some text above to tokenize it.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {userTokens.map((token, index) => (
                        <TokenChip key={index} {...token} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {currentStep === 1 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    Each token is mapped to a unique integer ID from the vocabulary:
                  </p>
                  <div className="space-y-2">
                    {userTokens.map((token, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-4 p-3 bg-gray-800 rounded-lg"
                      >
                        <span className="font-mono text-white px-3 py-1 bg-blue-500/20 rounded">
                          {visualizeToken(token.token)}
                        </span>
                        <span className="text-gray-400">→</span>
                        <span className="font-mono text-purple-400 px-3 py-1 bg-purple-500/20 rounded">
                          {token.id}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    Token IDs are converted to high-dimensional vectors (simplified to 16
                    dimensions for visualization; values are deterministic examples, not real
                    embeddings):
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left">
                          <th className="p-2 text-gray-400">Token ID</th>
                          {Array.from({ length: 8 }).map((_, i) => (
                            <th key={i} className="p-2 text-gray-400">
                              D{i}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {shownTokens.map((token, index) => (
                          <tr key={index} className="border-t border-gray-800">
                            <td className="p-2 text-purple-400 font-mono">{token.id}</td>
                            {Array.from({ length: 8 }).map((_, i) => (
                              <td key={i} className="p-2 text-gray-300 font-mono">
                                {mockEmbeddingValue(token.id, i).toFixed(3)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-sm text-gray-500 mt-4">
                    In GPT-3, embeddings are 12,288 dimensions. In GPT-4, they&apos;re even
                    larger. Each token&apos;s row in the embedding table is what the model
                    actually reads — never the letters themselves.
                  </p>
                </div>
              )}

              {currentStep === 3 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    Positional encoding adds order information. Transformers have no inherent
                    sense of sequence.
                  </p>
                  <div className="bg-gray-800 p-4 rounded-lg mb-4">
                    <p className="font-mono text-sm text-white mb-2">
                      PE(pos, 2i) = sin(pos / 10000^(2i/d))
                    </p>
                    <p className="font-mono text-sm text-white">
                      PE(pos, 2i+1) = cos(pos / 10000^(2i/d))
                    </p>
                  </div>
                  <div className="h-32 bg-gray-800 rounded-lg flex items-center justify-center relative overflow-hidden">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="absolute"
                        style={{
                          left: `${20 + i * 15}%`,
                          width: "10%",
                          height: `${20 + Math.sin(i * 0.8) * 30 + 40}%`,
                          backgroundColor: `rgba(59, 130, 246, ${0.3 + (i / 5) * 0.4})`,
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Visualized: Sinusoidal waves representing position encoding for each token
                    position
                  </p>
                </div>
              )}

              {currentStep === 4 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    Self-attention lets tokens &quot;attend&quot; to each other. Each row shows
                    where a token looks — and tokens can only look <em>back</em> (values are
                    illustrative, rows sum to 1):
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left">
                          <th className="p-2 text-gray-400">↓ attends to →</th>
                          {shownTokens.map((token, index) => (
                            <th key={index} className="p-2 text-gray-400">
                              {token.token.trim().substring(0, 8)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {attention.map((row, rowIndex) => (
                          <tr key={rowIndex} className="border-t border-gray-800">
                            <td className="p-2 text-blue-400">
                              {shownTokens[rowIndex]?.token.trim().substring(0, 8)}
                            </td>
                            {row.map((val, colIndex) => (
                              <td
                                key={colIndex}
                                className="p-2"
                                style={{
                                  backgroundColor:
                                    colIndex > rowIndex
                                      ? "rgba(31, 41, 55, 0.5)"
                                      : `rgba(59, 130, 246, ${val * 2})`,
                                  color: val > 0.5 ? "white" : "gray",
                                }}
                              >
                                {colIndex > rowIndex ? "—" : val.toFixed(2)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Brighter blue = stronger attention. The upper-right triangle is dark because
                    tokens cannot attend to the future.
                  </p>
                </div>
              )}

              {currentStep === 5 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    Information flows through feed-forward layers and normalization:
                  </p>
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="px-4 py-2 bg-green-500/20 border border-green-500 rounded text-green-400">
                        Self-Attention
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="px-4 py-2 bg-yellow-500/20 border border-yellow-500 rounded text-yellow-400">
                        Add &amp; Norm
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="px-4 py-2 bg-blue-500/20 border border-blue-500 rounded text-blue-400">
                        Feed-Forward
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="px-4 py-2 bg-yellow-500/20 border border-yellow-500 rounded text-yellow-400">
                        Add &amp; Norm
                      </div>
                    </div>
                    <div className="text-center text-gray-500 mt-4">
                      This block is repeated 96 times in GPT-4!
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 6 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    The model predicts probabilities for the next token. Click a bar to select
                    that token in the next step:
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={SAMPLE_NEXT_TOKENS}>
                        <XAxis dataKey="token" tick={{ fill: "#9ca3af" }} />
                        <YAxis tick={{ fill: "#9ca3af" }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1f2937",
                            border: "1px solid #374151",
                            borderRadius: "8px",
                          }}
                          itemStyle={{ color: "#9ca3af" }}
                        />
                        <Bar
                          dataKey="probability"
                          onClick={(entry: unknown) => {
                            const payload = (entry as { payload?: { token?: string } })?.payload;
                            if (payload?.token) handlePickCandidate(payload.token);
                          }}
                        >
                          {SAMPLE_NEXT_TOKENS.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Illustrative distribution for the classic prompt &quot;The cat sat on
                    the&quot; — not real model output. Top predictions for the next token; the
                    model selects from the entire vocabulary.{" "}
                    <Link href="/fake-llm" className="text-blue-400 hover:underline">
                      See it done interactively in the Fake LLM Lab →
                    </Link>
                  </p>
                </div>
              )}

              {currentStep === 7 && (
                <div>
                  <p className="text-gray-400 mb-4">
                    The selected token is appended to the sequence, and the process repeats
                    (autoregressive generation):
                  </p>
                  <div className="bg-gray-800 p-6 rounded-lg">
                    <div className="flex flex-wrap gap-2 mb-4">
                      {userTokens.map((token, i) => (
                        <motion.div
                          key={`src-${i}`}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="px-3 py-1.5 bg-blue-500/20 border border-blue-500 rounded-md text-white font-mono"
                        >
                          {visualizeToken(token.token)}
                        </motion.div>
                      ))}
                      {generatedTokens.map((token, i) => (
                        <motion.div
                          key={`gen-${i}`}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="px-3 py-1.5 bg-green-500/20 border border-green-500 rounded-md text-green-300 font-mono"
                        >
                          {visualizeToken(token)}
                        </motion.div>
                      ))}
                    </div>
                    {generatedTokens.length < GENERATION_CAP ? (
                      <button
                        onClick={handleGenerate}
                        className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-semibold"
                      >
                        Generate Next Token ({generatedTokens.length}/{GENERATION_CAP})
                      </button>
                    ) : (
                      <div className="text-center text-gray-400">
                        ✓ Generation complete! The model would continue this loop until a stop
                        condition is met.
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Each click samples a token weighted by the probabilities above — this loop
                    is why responses stream token-by-token.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

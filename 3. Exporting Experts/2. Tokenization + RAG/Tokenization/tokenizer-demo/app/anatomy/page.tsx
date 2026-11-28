"use client";

import { useState, useMemo } from "react";
import TokenChip from "@/components/TokenChip";
import TokenizerSelector, { type TokenizerType } from "@/components/TokenizerSelector";
import { tokenizeWithInfo, getCharCount } from "@/lib/tokenizer";
import { TOKEN_EXAMPLES, MULTILINGUAL_EXAMPLES } from "@/lib/examples";

export default function AnatomyPage() {
  const [tokenizer, setTokenizer] = useState<TokenizerType>("cl100k_base");
  const [selectedExample, setSelectedExample] = useState<string | null>(null);

  const selectedExampleData = useMemo(() => {
    if (!selectedExample) return null;
    const example = TOKEN_EXAMPLES.find((e) => e.title === selectedExample);
    if (!example) return null;
    const tokens = tokenizeWithInfo(example.text, tokenizer);
    const tokenCount = tokens.length;
    const charCount = getCharCount(example.text);
    // Chars per token — higher = more efficient (matches the Tokenize It! page)
    const ratio = tokenCount > 0 ? (charCount / tokenCount).toFixed(2) : "0.00";
    return { example, tokens, tokenCount, charCount, ratio };
  }, [selectedExample, tokenizer]);

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Token Anatomy</h1>
          <p className="text-xl text-gray-400">
            Explore tokenization quirks and understand why tokens behave the way they do
          </p>
        </div>

        <div className="mb-8 bg-gray-900 rounded-lg border border-gray-800 p-6 sm:max-w-md">
          <TokenizerSelector value={tokenizer} onChange={setTokenizer} />
        </div>

        <div className="space-y-12">
          <section>
            <h2 className="text-2xl font-bold text-white mb-6">🔬 Interactive Examples</h2>
            <p className="text-gray-400 mb-6">
              Click on any example to see how it gets tokenized
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {TOKEN_EXAMPLES.map((example) => {
                const isSelected = selectedExample === example.title;
                return (
                  <div
                    key={example.title}
                    className={`bg-gray-900 rounded-lg border border-gray-800 p-6 cursor-pointer transition-all hover:border-purple-500 ${
                      isSelected ? "border-purple-500 bg-purple-900/10" : ""
                    }`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedExample(example.title)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedExample(example.title);
                      }
                    }}
                  >
                    <h3 className="text-lg font-semibold text-white mb-2">{example.title}</h3>
                    <p className="text-sm text-gray-400 mb-4">{example.description}</p>
                    <div className="bg-gray-800 rounded p-3 font-mono text-sm text-gray-300 break-all">
                      {example.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedExampleData && (
              <div className="mt-6 bg-gray-900 rounded-lg border border-gray-800 p-6">
                <h3 className="text-xl font-semibold text-white mb-4">
                  Tokenization for &quot;{selectedExampleData.example.title}&quot;
                </h3>
                <div className="flex flex-wrap gap-2 mb-6">
                  {selectedExampleData.tokens.map((token, index) => (
                    <TokenChip key={index} {...token} />
                  ))}
                </div>
                <div className="bg-gray-800 rounded-lg p-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-3xl font-bold text-blue-400">
                        {selectedExampleData.tokenCount}
                      </div>
                      <div className="text-sm text-gray-400">Tokens</div>
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-green-400">
                        {selectedExampleData.charCount}
                      </div>
                      <div className="text-sm text-gray-400">Characters</div>
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-purple-400">
                        {selectedExampleData.ratio}
                      </div>
                      <div className="text-sm text-gray-400">Chars / Token</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-6">🌍 Multilingual Comparison</h2>
            <p className="text-gray-400 mb-6">
              See how different languages are tokenized differently — counts update with the
              selected tokenizer
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MULTILINGUAL_EXAMPLES.map((item) => {
                const tokens = tokenizeWithInfo(item.text, tokenizer);
                return (
                  <div
                    key={item.language}
                    className="bg-gray-900 rounded-lg border border-gray-800 p-6"
                  >
                    <div className="flex items-center justify-between mb-3 gap-4">
                      <h3 className="text-lg font-semibold text-white">{item.language}</h3>
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-bold text-blue-400">{tokens.length}</div>
                        <div className="text-xs text-gray-400">tokens</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tokens.slice(0, 24).map((token, index) => (
                        <TokenChip key={index} {...token} />
                      ))}
                      {tokens.length > 24 && (
                        <span className="text-sm text-gray-500 self-center">
                          +{tokens.length - 24} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-6">💡 Key Insights</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
                <h3 className="text-xl font-semibold text-white mb-3">Why This Matters</h3>
                <ul className="space-y-2 text-gray-400">
                  <li>• More tokens = higher API costs</li>
                  <li>• Longer prompts = slower responses</li>
                  <li>• Prompt engineering affects tokenization</li>
                  <li>• Language choice impacts efficiency</li>
                </ul>
              </div>
              <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
                <h3 className="text-xl font-semibold text-white mb-3">Tips for Efficiency</h3>
                <ul className="space-y-2 text-gray-400">
                  <li>• Use concise language</li>
                  <li>• Avoid unnecessary punctuation</li>
                  <li>• Use programming languages when appropriate</li>
                  <li>• Consider using GPT-4o for better tokenization</li>
                </ul>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

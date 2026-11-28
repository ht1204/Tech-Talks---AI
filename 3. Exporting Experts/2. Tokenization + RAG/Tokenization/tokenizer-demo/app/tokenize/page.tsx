"use client";

import { useState, useMemo } from "react";
import TokenChip from "@/components/TokenChip";
import TokenizerSelector, { TokenizerType } from "@/components/TokenizerSelector";
import TokenTable from "@/components/TokenTable";
import { tokenizeWithInfo, getCharCount, getTokenCount } from "@/lib/tokenizer";

export default function TokenizePage() {
  const [text, setText] = useState("");
  const [tokenizer, setTokenizer] = useState<TokenizerType>("cl100k_base");

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
  };

  const handleTokenizerChange = (newTokenizer: TokenizerType) => {
    setTokenizer(newTokenizer);
  };

  const tokens = useMemo(() => {
    if (!text.trim()) return [];
    return tokenizeWithInfo(text, tokenizer);
  }, [text, tokenizer]);

  const charCount = useMemo(() => getCharCount(text), [text]);
  const tokenCount = useMemo(() => getTokenCount(text, tokenizer), [text, tokenizer]);
  const ratio = useMemo(
    () => (tokenCount > 0 ? (charCount / tokenCount).toFixed(2) : "0.00"),
    [charCount, tokenCount]
  );

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">Tokenize It!</h1>
          <p className="text-xl text-gray-400">
            Type below to see how text breaks into tokens in real-time
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <label htmlFor="text-input" className="block text-sm font-medium text-gray-300 mb-2">
                Enter your text:
              </label>
              <textarea
                id="text-input"
                value={text}
                onChange={handleTextChange}
                className="w-full h-40 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Start typing to tokenize..."
              />
            </div>

            {tokens.length > 0 && (
              <>
                <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
                  <h2 className="text-lg font-semibold text-white mb-4">Tokens</h2>
                  <div className="flex flex-wrap gap-2">
                    {tokens.map((token, index) => (
                      <TokenChip key={index} {...token} />
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-white mb-4">Token Details</h2>
                  <TokenTable tokens={tokens} />
                </div>
              </>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <TokenizerSelector value={tokenizer} onChange={handleTokenizerChange} />
            </div>

            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Statistics</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Characters:</span>
                  <span className="text-2xl font-bold text-blue-400">{charCount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Tokens:</span>
                  <span className="text-2xl font-bold text-purple-400">{tokenCount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Ratio (chars/token):</span>
                  <span className="text-2xl font-bold text-green-400">{ratio}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">💡 Tip</h2>
              <p className="text-gray-400 text-sm">
                Try typing the same text with different tokenizers to see how they
                handle tokenization differently!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
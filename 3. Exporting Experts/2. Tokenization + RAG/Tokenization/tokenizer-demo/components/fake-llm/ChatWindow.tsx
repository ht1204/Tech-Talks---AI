"use client";

import { useState } from "react";
import TokenChip from "@/components/TokenChip";
import type { BudgetTokenInfo } from "@/lib/fake-llm/vocab-budget";
import type { ChatMessage } from "@/lib/fake-llm/types";

export interface StreamState {
  messageId: number;
  total: number;
  revealed: number;
}

export interface ChatWindowProps {
  messages: ChatMessage[];
  tokensByMessage: Map<number, BudgetTokenInfo[]>;
  stream: StreamState | null;
  onSend: (text: string) => void;
  onReset: () => void;
  userName: string;
  maxTokens: number;
}

export default function ChatWindow({
  messages,
  tokensByMessage,
  stream,
  onSend,
  onReset,
  userName,
  maxTokens,
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const isStreaming = stream !== null;

  const handleSend = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    onSend(text);
    setInput("");
  };

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 flex flex-col h-[640px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Chat with FakeGPT-µ
          </h2>
          <p className="text-xs text-gray-500">
            The intelligence is canned. The tokenizer, costs and context are real.
          </p>
        </div>
        <button
          onClick={onReset}
          disabled={messages.length === 0}
          className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded-lg hover:bg-gray-700 disabled:opacity-40"
        >
          Reset
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-16 px-8">
            <p className="text-lg mb-2">
              {userName ? `Hi ${userName}! ` : ""}Say something — ask{" "}
              <span className="text-gray-300 font-mono text-sm">
                &quot;how many tokens?&quot;
              </span>
              ,{" "}
              <span className="text-gray-300 font-mono text-sm">
                &quot;what does it cost?&quot;
              </span>{" "}
              or <span className="text-gray-300 font-mono text-sm">&quot;are you real?&quot;</span>
            </p>
            <p className="text-sm text-gray-600">
              Then shrink my vocabulary budget on the left and ask again.
            </p>
          </div>
        )}

        {messages.map((message) => {
          const tokens = tokensByMessage.get(message.id) ?? [];
          const isUser = message.role === "user";
          const isStreamingThis = stream?.messageId === message.id;
          const capped = !isUser && tokens.length > maxTokens;
          const visibleCount = isStreamingThis
            ? stream!.revealed
            : isUser
              ? tokens.length
              : Math.min(tokens.length, maxTokens);
          const visible = tokens.slice(0, visibleCount);

          return (
            <div
              key={message.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[95%] rounded-xl px-4 py-3 border ${
                  isUser
                    ? "bg-gray-800 border-gray-700"
                    : "bg-blue-950/40 border-blue-900"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`text-xs font-semibold ${
                      isUser ? "text-gray-400" : "text-blue-400"
                    }`}
                  >
                    {isUser
                      ? userName || "You"
                      : "FakeGPT-µ"}
                  </span>
                  {!isUser && message.intent && (
                    <span className="text-[10px] text-gray-500 font-mono bg-gray-800 rounded px-1.5 py-0.5">
                      intent: {message.intent}
                    </span>
                  )}
                </div>

                {isUser && (
                  <p className="text-gray-100 mb-2 whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                )}

                <div className="flex flex-wrap gap-0.5">
                  {visible.map((token, index) => (
                    <TokenChip key={index} {...token} />
                  ))}
                  {isStreamingThis && (
                    <span className="inline-flex items-center m-1 px-2 text-blue-300 animate-pulse font-mono">
                      ▌
                    </span>
                  )}
                </div>

                {!isUser && !isStreamingThis && (
                  <p className="text-gray-300 mt-2 text-sm whitespace-pre-wrap">
                    {message.content}
                  </p>
                )}

                {capped && !isStreamingThis && (
                  <p className="text-xs text-amber-400 mt-1">
                    ⚠ truncated at max_tokens ({maxTokens}) — {tokens.length} tokens
                    wanted. A tiny vocabulary makes even short replies expensive.
                  </p>
                )}

                <div className="text-[11px] text-gray-500 mt-1">
                  {isStreamingThis
                    ? `${stream!.revealed}/${stream!.total} tokens…`
                    : `${visibleCount} tokens`}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-gray-800 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={isStreaming}
            placeholder={
              isStreaming ? "Generating tokens…" : "Type a message and press Enter…"
            }
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            aria-label="Chat message"
          />
          <button
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold disabled:opacity-40 disabled:hover:bg-blue-600"
          >
            Send
          </button>
        </div>
        <p className="text-[11px] text-gray-600 mt-1.5">
          Press Enter to send. Each reply is &quot;generated&quot; token-by-token —
          watch words shatter when the vocabulary is small.
        </p>
      </div>
    </div>
  );
}

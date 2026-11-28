"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TokenizerConfigPanel from "@/components/fake-llm/TokenizerConfigPanel";
import ChatWindow, { type StreamState } from "@/components/fake-llm/ChatWindow";
import MessageStats, { type UserMessageStats } from "@/components/fake-llm/MessageStats";
import ContextMeter from "@/components/fake-llm/ContextMeter";
import NameInTokens from "@/components/fake-llm/NameInTokens";
import VocabPeek from "@/components/fake-llm/VocabPeek";
import PromptBreakdownPanel from "@/components/fake-llm/PromptBreakdown";
import { DEFAULT_CONFIG } from "@/lib/fake-llm/config";
import {
  encodeWithVocabBudget,
  countExtraFragments,
} from "@/lib/fake-llm/vocab-budget";
import {
  buildPromptBreakdown,
  fitMessagesToContext,
} from "@/lib/fake-llm/chat-format";
import { generateReply } from "@/lib/fake-llm/engine";
import { ENCODINGS, getTokenCount, getCharCount } from "@/lib/tokenizer";
import { calculateCost } from "@/lib/cost-data";
import { formatUsd } from "@/lib/fake-llm/format";
import type { ChatMessage, FakeLlmConfig } from "@/lib/fake-llm/types";
import type { BudgetTokenInfo } from "@/lib/fake-llm/vocab-budget";

const MS_PER_TOKEN = 45;

export default function FakeLlmPage() {
  const [config, setConfig] = useState<FakeLlmConfig>(DEFAULT_CONFIG);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stream, setStream] = useState<StreamState | null>(null);
  const nextIdRef = useRef(1);

  const fullVocab = ENCODINGS[config.encoding].usableVocabSize;

  // Live tokenization: config changes retokenize the whole history.
  const tokensByMessage = useMemo(() => {
    const map = new Map<number, BudgetTokenInfo[]>();
    for (const message of messages) {
      map.set(
        message.id,
        encodeWithVocabBudget(message.content, config.encoding, config.vocabBudget)
      );
    }
    return map;
  }, [messages, config.encoding, config.vocabBudget]);

  const contextFit = useMemo(
    () =>
      fitMessagesToContext(
        messages,
        config.encoding,
        config.vocabBudget,
        config.model.contextWindow,
        config.showFormatOverhead
      ),
    [messages, config.encoding, config.vocabBudget, config.model, config.showFormatOverhead]
  );

  const breakdown = useMemo(
    () =>
      buildPromptBreakdown(
        contextFit.kept,
        config.encoding,
        config.vocabBudget,
        config.showFormatOverhead
      ),
    [contextFit.kept, config.encoding, config.vocabBudget, config.showFormatOverhead]
  );

  const lastUserStats = useMemo<UserMessageStats | null>(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return null;
    const tokens = tokensByMessage.get(lastUser.id) ?? [];
    const fullTokens = getTokenCount(lastUser.content, config.encoding);
    const inputCost = (tokens.length / 1_000_000) * config.model.inputPricePer1M;
    return {
      content: lastUser.content,
      tokens: tokens.length,
      fullTokens,
      chars: getCharCount(lastUser.content),
      extraFragments: countExtraFragments(tokens),
      cost: inputCost,
      multiplier: fullTokens > 0 ? tokens.length / fullTokens : 1,
    };
  }, [messages, tokensByMessage, config.encoding, config.model]);

  const runningCost = useMemo(() => {
    const outputTokens = messages
      .filter((m) => m.role === "assistant")
      .reduce((sum, m) => sum + (tokensByMessage.get(m.id)?.length ?? 0), 0);
    return calculateCost(breakdown.totalTokens, outputTokens, config.model);
  }, [messages, tokensByMessage, breakdown.totalTokens, config.model]);

  const handleConfigChange = (patch: Partial<FakeLlmConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSend = (text: string) => {
    const userTokens = encodeWithVocabBudget(
      text,
      config.encoding,
      config.vocabBudget
    );
    const fullTokens = getTokenCount(text, config.encoding);
    const contextPct =
      config.model.contextWindow > 0
        ? (
            (contextFit.promptTokens / config.model.contextWindow) *
            100
          ).toFixed(1)
        : "0";

    const reply = generateReply(
      text,
      {
        name: config.userName.trim(),
        tokens: userTokens.length,
        fullTokens,
        chars: getCharCount(text),
        ratio: userTokens.length > 0 ? (getCharCount(text) / userTokens.length).toFixed(2) : "0",
        encodingLabel: ENCODINGS[config.encoding].label,
        vocab: config.vocabBudget,
        fullVocab,
        model: config.model.name,
        msgCost: formatUsd((userTokens.length / 1_000_000) * config.model.inputPricePer1M),
        contextUsed: contextFit.promptTokens,
        contextWindow: config.model.contextWindow,
        contextPct,
      },
      config.temperature,
      messages.length
    );

    const userId = nextIdRef.current++;
    const assistantId = nextIdRef.current++;

    setMessages((prev) => [
      ...prev,
      { id: userId, role: "user", content: text },
      { id: assistantId, role: "assistant", content: reply.reply, intent: reply.intent },
    ]);

    const replyTokens = encodeWithVocabBudget(
      reply.reply,
      config.encoding,
      config.vocabBudget
    );
    setStream({
      messageId: assistantId,
      total: Math.min(replyTokens.length, config.maxTokens),
      revealed: 0,
    });
  };

  const handleReset = () => {
    setMessages([]);
    setStream(null);
  };

  // Token-by-token "generation" (simulated streaming).
  useEffect(() => {
    if (!stream) return;
    if (stream.revealed >= stream.total) {
      const done = setTimeout(() => setStream(null), 400);
      return () => clearTimeout(done);
    }
    const tick = setTimeout(() => {
      setStream((s) => (s ? { ...s, revealed: s.revealed + 1 } : s));
    }, MS_PER_TOKEN);
    return () => clearTimeout(tick);
  }, [stream]);

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-white mb-3">Fake LLM Lab</h1>
          <p className="text-xl text-gray-400">
            Configure a tokenizer, chat with a fake model, and watch every token,
            cost and limit respond live.
          </p>
        </div>

        <div className="mb-8 bg-amber-950/40 border border-amber-800 rounded-lg p-4 flex gap-3 items-start">
          <span className="text-amber-400 text-lg leading-none mt-0.5">⚠</span>
          <p className="text-sm text-amber-200/90">
            <span className="font-semibold">This LLM is fake.</span> Replies come
            from a rule-based template engine — no neural network involved. But the
            tokenizer is 100% real (gpt-tokenizer, the same BPE algorithm OpenAI
            uses): every token count, cost, and context number is what a real model
            would experience with this configuration.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-1">
            <div className="xl:sticky xl:top-20">
              <TokenizerConfigPanel config={config} onChange={handleConfigChange} />
            </div>
          </div>

          <div className="xl:col-span-2 space-y-6">
            <ChatWindow
              messages={messages}
              tokensByMessage={tokensByMessage}
              stream={stream}
              onSend={handleSend}
              onReset={handleReset}
              userName={config.userName.trim()}
              maxTokens={config.maxTokens}
            />
            {messages.length > 0 && (
              <PromptBreakdownPanel
                breakdown={breakdown}
                includeFormat={config.showFormatOverhead}
                isGpt2={config.encoding === "gpt2"}
              />
            )}
          </div>

          <div className="xl:col-span-1 space-y-6">
            <MessageStats stats={lastUserStats} />
            <ContextMeter
              promptTokens={breakdown.totalTokens}
              contextWindow={config.model.contextWindow}
              formatOverhead={config.showFormatOverhead ? breakdown.formatOverhead : 0}
              forgotten={contextFit.forgotten.map((m) => m.content)}
              runningCost={runningCost}
              messageCount={contextFit.kept.length}
            />
            <NameInTokens
              name={config.userName}
              encoding={config.encoding}
              budget={config.vocabBudget}
            />
            <VocabPeek encoding={config.encoding} budget={config.vocabBudget} />
          </div>
        </div>
      </div>
    </div>
  );
}

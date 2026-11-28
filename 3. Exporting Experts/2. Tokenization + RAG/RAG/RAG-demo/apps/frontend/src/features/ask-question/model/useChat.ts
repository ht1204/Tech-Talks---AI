import { useState } from 'react';
import { ragApi } from '@/shared/api/ragApi';
import type { ChatMessage } from './types';

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [querying, setQuerying] = useState(false);

  async function ask(): Promise<void> {
    if (!question.trim() || querying) return;

    const userQuestion = question.trim();
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', content: userQuestion }]);
    setQuerying(true);

    try {
      const result = await ragApi.query(userQuestion);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.answer, sources: result.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Error: ${err instanceof Error ? err.message : 'Query failed'}`,
        },
      ]);
    } finally {
      setQuerying(false);
    }
  }

  return { messages, question, setQuestion, querying, ask };
}

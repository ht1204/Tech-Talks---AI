import type { FormEvent } from 'react';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Input } from '@/shared/ui/Input';
import { Spinner } from '@/shared/ui/Spinner';
import { useChat } from '../model/useChat';
import { bubbleBot, card, inputRow, messages, questionInput } from './chat.styles';
import { MessageItem } from './MessageItem';

export function ChatPanel() {
  const { messages: chatMessages, question, setQuestion, querying, ask } = useChat();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask();
  }

  return (
    <Card title="2. Ask Questions About Your Documents" style={card}>
      <div style={messages}>
        {chatMessages.length === 0 ? (
          <EmptyState>
            Upload documents above, then ask questions here.
            <br />
            The system will retrieve relevant chunks and generate an answer using Ollama.
          </EmptyState>
        ) : (
          chatMessages.map((message, index) => <MessageItem key={index} message={message} />)
        )}
        {querying && (
          <div style={bubbleBot}>
            <Spinner />
            Searching documents and generating answer...
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} style={inputRow}>
        <Input
          type="text"
          placeholder="Ask a question about your documents..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          style={questionInput}
          disabled={querying}
        />
        <Button type="submit" disabled={querying || !question.trim()} style={{ opacity: querying ? 0.6 : 1 }}>
          Ask
        </Button>
      </form>
    </Card>
  );
}

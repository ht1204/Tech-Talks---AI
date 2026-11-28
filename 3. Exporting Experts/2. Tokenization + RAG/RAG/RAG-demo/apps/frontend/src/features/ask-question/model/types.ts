import type { Source } from '@/entities/document';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
  sources?: Source[];
}

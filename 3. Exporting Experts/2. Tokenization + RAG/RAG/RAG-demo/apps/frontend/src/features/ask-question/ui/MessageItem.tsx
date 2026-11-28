import type { ChatMessage } from '../model/types';
import { bubbleBot, bubbleUser } from './chat.styles';
import { SourcesList } from './SourcesList';

interface MessageItemProps {
  message: ChatMessage;
}

export function MessageItem({ message }: MessageItemProps) {
  return (
    <div>
      <div style={message.role === 'user' ? bubbleUser : bubbleBot}>{message.content}</div>
      {message.sources && message.sources.length > 0 && <SourcesList sources={message.sources} />}
    </div>
  );
}

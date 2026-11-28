import type { HealthResponse } from '@rag-demo/shared-types';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { getOllamaStatus } from '../model/getOllamaStatus';
import * as styles from './RagHeader.styles';

interface RagHeaderProps {
  health: HealthResponse | null;
}

export function RagHeader({ health }: RagHeaderProps) {
  const { variant, label } = getOllamaStatus(health);

  return (
    <header style={styles.header}>
      <h1 style={styles.title}>RAG MVP - Tech Talk Demo</h1>
      <p style={styles.subtitle}>Retrieval-Augmented Generation with Node.js + Ollama</p>
      <StatusBadge variant={variant}>{label}</StatusBadge>
    </header>
  );
}

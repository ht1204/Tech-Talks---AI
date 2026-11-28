import type { DocumentInfo } from '@/entities/document';
import { formatDateTime, pluralize } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as styles from './DocumentsPanel.styles';

interface DocumentsPanelProps {
  documents: DocumentInfo[];
  onDelete: (id: string) => void;
}

export function DocumentsPanel({ documents, onDelete }: DocumentsPanelProps) {
  return (
    <Card title={`Knowledge Base (${pluralize(documents.length, 'document')})`}>
      {documents.length === 0 ? (
        <EmptyState>No documents yet. Upload some to get started.</EmptyState>
      ) : (
        documents.map((doc) => (
          <div key={doc.id} style={styles.item}>
            <div>
              <div style={styles.name}>{doc.name}</div>
              <div style={styles.meta}>
                {doc.chunksCount} chunks | {formatDateTime(doc.uploadedAt)}
              </div>
            </div>
            <Button variant="danger" onClick={() => onDelete(doc.id)}>
              Delete
            </Button>
          </div>
        ))
      )}
    </Card>
  );
}

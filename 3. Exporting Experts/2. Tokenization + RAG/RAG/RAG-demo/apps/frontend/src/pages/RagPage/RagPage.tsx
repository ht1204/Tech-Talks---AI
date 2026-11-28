import { useEffect } from 'react';
import { ChatPanel } from '@/features/ask-question';
import { DocumentsPanel, useDocuments } from '@/features/manage-documents';
import { UploadPanel } from '@/features/upload-document';
import { useHealth } from './model/useHealth';
import { PipelineDiagram } from './ui/PipelineDiagram';
import { RagHeader } from './ui/RagHeader';
import { app, grid } from './RagPage.styles';

export function RagPage() {
  const health = useHealth();
  const { documents, load, remove } = useDocuments();

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div style={app}>
      <RagHeader health={health} />
      <PipelineDiagram />

      <div style={grid}>
        <UploadPanel onUploaded={load} />
        <DocumentsPanel documents={documents} onDelete={remove} />
      </div>

      <ChatPanel />
    </div>
  );
}

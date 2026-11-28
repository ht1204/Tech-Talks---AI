import { useCallback, useState } from 'react';
import { ragApi } from '@/shared/api/ragApi';
import type { DocumentInfo } from '@/entities/document';

export function useDocuments() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);

  const load = useCallback(async () => {
    try {
      const stats = await ragApi.getDocuments();
      setDocuments(stats.documents);
    } catch (err) {
      console.error('Failed to load documents:', err);
    }
  }, []);

  const remove = useCallback(
    async (id: string) => {
      try {
        await ragApi.deleteDocument(id);
        await load();
      } catch (err) {
        console.error('Failed to delete:', err);
      }
    },
    [load]
  );

  return { documents, load, remove };
}

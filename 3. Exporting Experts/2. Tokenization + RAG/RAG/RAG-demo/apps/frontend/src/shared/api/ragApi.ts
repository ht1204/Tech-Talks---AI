import type {
  HealthResponse,
  QueryResult,
  StatsResponse,
  TextUploadRequest,
  UploadResponse,
} from '@rag-demo/shared-types';
import { fetchJSON } from './httpClient';

const BASE_URL = '/api';

function postJSON<T>(url: string, body: unknown): Promise<T> {
  return fetchJSON<T>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export const ragApi = {
  health: () => fetchJSON<HealthResponse>(`${BASE_URL}/health`),

  getDocuments: () => fetchJSON<StatsResponse>(`${BASE_URL}/documents`),

  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchJSON<UploadResponse>(`${BASE_URL}/documents`, {
      method: 'POST',
      body: formData,
    });
  },

  uploadText: (request: TextUploadRequest) =>
    postJSON<UploadResponse>(`${BASE_URL}/documents`, request),

  deleteDocument: (id: string) =>
    fetchJSON<void>(`${BASE_URL}/documents/${id}`, { method: 'DELETE' }),

  query: (question: string) => postJSON<QueryResult>(`${BASE_URL}/query`, { question }),
};

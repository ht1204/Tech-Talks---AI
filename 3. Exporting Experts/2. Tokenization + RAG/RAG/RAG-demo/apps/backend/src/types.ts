// Types for the RAG system
//
// API response shapes (DocumentInfo, StatsResponse, QueryResult) come from the
// shared-types package so the backend and the frontend always agree on the contract.

import type { DocumentInfo, StatsResponse, QueryResult } from '@rag-demo/shared-types';

export type { DocumentInfo, StatsResponse, QueryResult };

export interface DocumentChunk {
  id: string;
  documentId: string;
  documentName: string;
  content: string;
  chunkIndex: number;
  embedding: number[];
}

export interface Document {
  id: string;
  name: string;
  content: string;
  chunksCount: number;
  uploadedAt: string;
}

export interface OllamaEmbeddingResponse {
  embedding: number[];
}

export interface OllamaGenerateResponse {
  response: string;
  done: boolean;
}

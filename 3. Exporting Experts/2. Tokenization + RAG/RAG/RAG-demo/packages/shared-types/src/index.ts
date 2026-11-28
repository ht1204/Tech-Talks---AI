export interface DocumentInfo {
  id: string;
  name: string;
  chunksCount: number;
  uploadedAt: string;
}

export interface StatsResponse {
  documentsCount: number;
  chunksCount: number;
  documents: DocumentInfo[];
}

export interface Source {
  documentName: string;
  chunkContent: string;
  similarity: number;
}

export interface QueryRequest {
  question: string;
  topK?: number;
}

export interface QueryResult {
  answer: string;
  sources: Source[];
}

export interface TextUploadRequest {
  name: string;
  text: string;
}

export interface UploadResponse {
  message: string;
  document: DocumentInfo;
}

export interface OllamaStatus {
  healthy: boolean;
  models: string[];
  missingModels?: string[];
  error?: string;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  ollama: OllamaStatus;
  store: {
    documents: number;
    chunks: number;
  };
}

export interface ApiErrorBody {
  error: string;
}

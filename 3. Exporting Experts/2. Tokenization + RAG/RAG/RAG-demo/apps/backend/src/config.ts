function toInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = {
  port: toInt(process.env.PORT, 3001),
  ollamaUrl: process.env.OLLAMA_URL || 'http://localhost:11434',
  embeddingModel: process.env.EMBEDDING_MODEL || 'nomic-embed-text',
  generationModel: process.env.GENERATION_MODEL || 'qwen2.5:1.5b',
  chunkSize: toInt(process.env.CHUNK_SIZE, 500),
  chunkOverlap: toInt(process.env.CHUNK_OVERLAP, 50),
  defaultTopK: toInt(process.env.TOP_K, 3),
  maxUploadMb: toInt(process.env.MAX_UPLOAD_MB, 5),
  allowedExtensions: ['.txt', '.md', '.pdf'],
};

export function getRequiredModels(): string[] {
  return [config.embeddingModel, config.generationModel];
}

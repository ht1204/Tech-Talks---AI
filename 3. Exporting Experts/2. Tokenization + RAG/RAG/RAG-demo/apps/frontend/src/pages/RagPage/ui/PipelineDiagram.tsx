import { diagram } from './PipelineDiagram.styles';

const PIPELINE = `  RAG Pipeline:

  INGEST:  Upload doc --> Chunk text --> Embed chunks (Ollama) --> Store vectors (in-memory)
                                                                         |
  QUERY:   Question --> Embed query (Ollama) --> Cosine similarity search --+
               |                                        |
               +-- Prompt = question + top-K chunks --> Ollama LLM --> Answer`;

export function PipelineDiagram() {
  return <div style={diagram}>{PIPELINE}</div>;
}

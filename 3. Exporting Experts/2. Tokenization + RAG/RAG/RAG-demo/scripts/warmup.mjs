const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
const embeddingModel = process.env.OLLAMA_EMBEDDING_MODEL || process.env.EMBEDDING_MODEL || 'nomic-embed-text';
const generationModel = process.env.GENERATION_MODEL || 'qwen2.5:1.5b';

async function post(path, body) {
  const start = performance.now();
  const response = await fetch(`${ollamaUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${path} failed: HTTP ${response.status} ${await response.text()}`);
  }
  const data = await response.json();
  return { seconds: ((performance.now() - start) / 1000).toFixed(1), data };
}

console.log(`Warming up Ollama at ${ollamaUrl}`);
console.log(`  embedding model:  ${embeddingModel}`);
console.log(`  generation model: ${generationModel}\n`);

try {
  const embed = await post('/api/embeddings', { model: embeddingModel, prompt: 'warmup' });
  console.log(`[ok] embeddings ready in ${embed.seconds}s (${embed.data.embedding.length} dimensions)`);

  const generate = await post('/api/generate', { model: generationModel, prompt: 'warmup', stream: false });
  console.log(`[ok] generation ready in ${generate.seconds}s`);

  console.log('\nModels are warm. The first real request will be fast.');
} catch (err) {
  console.error(`\n[error] ${err.message}`);
  console.error('Is Ollama running? Start it with: ollama serve');
  process.exit(1);
}

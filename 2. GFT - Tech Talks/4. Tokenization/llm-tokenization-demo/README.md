# LLM Tokenization Demo

Interactive web application that visualizes **how Large Language Models process text through tokenization**, from basic token breakdown to full inference pipeline. Built for a tech talk presentation to make LLM internals explicit and explainable.

## What You'll See

The app demonstrates the complete journey of how an LLM processes a prompt:

1. **Tokenization** — Text splits into tokens using subword tokenization (GPT-2, GPT-4, or GPT-4o)
2. **Token IDs** — Each token maps to unique integer IDs from the vocabulary
3. **Embedding** — Token IDs become high-dimensional vectors (visualized as heatmaps)
4. **Positional Encoding** — Sinusoidal waves add sequence order information (with math formula)
5. **Self-Attention** — Heatmap shows how tokens attend to each other (context understanding)
6. **Feed-Forward Layers** — Information flows through transformer blocks
7. **Output Probabilities** — Bar chart shows top-K next token predictions
8. **Token Generation** — Autoregressive loop builds responses token-by-token

Each section has interactive elements, animated visualizations, and explanations suitable for presentation to mixed technical audiences.

## Sections

| Section | Purpose | Key Features |
|---|---|---|
| **Tokenize It!** | Interactive tokenizer playground | Real-time tokenization, multiple tokenizer models, color-coded tokens, detailed token breakdown table |
| **Token Anatomy** | Explore tokenization quirks | 8+ pre-built examples (spaces, rare words, code, emoji, URLs), multilingual comparison across 8 languages |
| **Inference Pipeline** | Step-by-step LLM process | 8 animated stages with Play/Pause/Next/Previous controls, mathematical formulas, attention heatmaps |
| **Playground** | Token statistics & cost calculator | Token counter, cost estimator for 5+ models, language comparison charts, context window visualizer |

### Tokenizer Models

| Model | Use Case | Description |
|---|---|---|
| **GPT-2 (p50k)** | Older models | GPT-2, GPT-3 original |
| **GPT-4 (cl100k)** | Current mainstream | GPT-3.5, GPT-4, GPT-4 Turbo |
| **GPT-4o (o200k)** | Latest models | GPT-4o, GPT-4o-mini (most efficient) |

### Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | Next.js 14+ (App Router) | React framework with file-based routing |
| **Styling** | Tailwind CSS | Utility-first CSS, dark theme optimized for presentations |
| **Tokenization** | gpt-tokenizer | Client-side tokenization (no API keys, works offline) |
| **Animations** | Framer Motion | Step-by-step pipeline animations, transitions |
| **Charts** | Recharts | Probability bar charts, language comparisons |
| **Language** | TypeScript | Type-safe development |

### Key Design Decisions

**Client-Only Tokenization**
- Uses `gpt-tokenizer` library (pure JavaScript, no WASM)
- No API keys or server required
- Works offline — perfect for presentations
- Mimics OpenAI's tokenization behavior

**Pre-Computed Mock Data**
- Embeddings, attention matrices, and probabilities are pre-computed
- Ensures consistent demo experience
- Avoids network dependencies during presentation
- Math is real (based on GPT-4 concepts) but simplified for visualization

**Dark Theme**
- Optimized for projector displays
- High contrast for readability
- Color-coded tokens stand out clearly
- Professional presentation aesthetic

## Getting Started

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

**No API keys required** — everything runs client-side!

### 1. Install dependencies

```bash
npm install
```

### 2. Start the development server

```bash
npm run dev
```

This starts the app at `http://localhost:3000`. Open this URL in your browser.

### 3. Build for production (optional)

```bash
npm run build
npm start
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server (port 3000) |
| `npm run build` | Create optimized production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint for code quality |

## Using the Demo for Presentations

### Recommended Flow

1. **Start with Landing Page**
   - Introduce the concept: "LLMs don't see words, they see tokens"
   - Show the 4 sections overview

2. **Tokenize It!**
   - Type simple text: "Hello world"
   - Show how it breaks into 3 tokens (Hello,  world, !)
   - Switch between models to show differences
   - Point out that spaces are separate tokens

3. **Token Anatomy** 
   - Click examples to show tokenization quirks:
     - Spaces matter → "Hello" vs " Hello"
     - Rare words fragment → "antidisestablishmentarianism"
     - Code is dense → fibonacci function
   - Show multilingual comparison → Chinese uses more tokens than English
   - Explain: "More tokens = higher cost = slower response"

4. **Inference Pipeline**  — Main demo
   - Explain: "Now let's see what happens inside the model"
   - Click "Play" or step through manually
   - Pause at each stage to explain:
     - Step 1-2: Tokenization + IDs (done)
     - Step 3: "Tokens become vectors" — show embedding heatmap
     - Step 4: "Models have no sense of order" — show sinusoidal waves + formula
     - Step 5: "Self-attention" — show heatmap, explain "cat attends to mat"
     - Step 6: "Feed-forward layers" — show transformer architecture
     - Step 7: "Model predicts next token" — show probability chart
     - Step 8: "And we repeat!" — show token generation loop
   - Have audience click "Generate Next Token" a few times

5. **Playground**
   - Show token counter for audience's questions
   - Show cost calculator: "This is why we pay attention to token count!"
   - Show language comparison: "Different languages = different costs"

### Presenter Tips

- **Interactive**: Ask audience what they think will happen before clicking
- **Relatable**: Use questions from the audience in the tokenizer
- **Math-Friendly**: Don't skip the math — show the formulas and explain visually
- **Cost-Aware**: Emphasize tokenization impact on API costs
- **Repetition**: Key concepts (tokens ≠ words) appear in every section

## Technical Details

### Tokenization Explained

**Why do we tokenize?**
- Models can only process numbers, not text
- Tokenization maps text → numbers (token IDs)
- Subword tokenization balances vocabulary size and flexibility
- Common words = 1 token, rare words = multiple tokens

**Why does tokenization matter?**
- **Cost**: APIs charge per token ($/1M tokens)
- **Speed**: More tokens = slower responses
- **Context**: Models have token limits (e.g., 128K tokens)
- **Efficiency**: Better tokenization = cheaper, faster, longer prompts

### Inference Pipeline (Deep Dive)

**Embedding Layer**
- Token ID → high-dimensional vector (e.g., 12,288 dims for GPT-3)
- Each dimension captures semantic meaning
- Similar tokens have similar embeddings (cosine similarity)

**Positional Encoding**
- Formula: `PE(pos, 2i) = sin(pos / 10000^(2i/d))`
- Adds order information since attention is position-agnostic
- Visualized as overlapping sinusoidal waves

**Self-Attention**
- Each token attends to all other tokens
- Attention weights = how much each token considers each other token
- Learned during training — model learns relationships (subject-verb, etc.)
- Visualized as heatmap: darker = stronger attention

**Autoregressive Generation**
- Model predicts next token given previous tokens
- Selected token is appended to sequence
- Process repeats until stop token or max length
- This is why responses "stream" token-by-token

### Cost Calculator Logic

```javascript
Input Cost = (Input Tokens / 1,000,000) × Input Price per 1M
Output Cost = (Output Tokens / 1,000,000) × Output Price per 1M
Total = Input Cost + Output Cost
```

Pricing based on real OpenAI API rates (as of 2025).

## Troubleshooting

### Port already in use?

```bash
# Find and kill process on port 3000
npx kill-port 3000
# Then run again
npm run dev
```

### Build errors?

```bash
# Clear cache and rebuild
rm -rf .next
rm -rf node_modules
npm install
npm run build
```

### Tokenization not working?

- Ensure `gpt-tokenizer` is installed
- Check browser console for errors
- Try a different browser (Chrome/Edge recommended)

## Future Enhancements (Optional)

- Add more tokenizer models (BERT, LLaMA)
- Save/export tokenization results
- Add real-time cost estimation in tokenizer
- Include more examples (code, markdown, JSON)
- Add GPT-3.5 comparison (older vs newer models)

## Learning Resources

- [OpenAI Tokenizer](https://platform.openai.com/tokenizer) — Official tokenizer tool
- [Understanding Transformers](https://jalammar.github.io/illustrated-transformer/) — Jay Alammar's guide
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) — Original transformer paper

---

**Built with Next.js 14 + TypeScript | Powered by gpt-tokenizer | Designed for GFT Tech Talks**
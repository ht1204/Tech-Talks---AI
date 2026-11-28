# Tokenizer Demo

Interactive web application that visualizes **how Large Language Models process text through tokenization**, from basic token breakdown to a full inference pipeline — plus a **Fake LLM Lab** where you configure a tokenizer yourself and chat with a (honest about being) fake model. Built for live tech talks to make LLM internals explicit and explainable.

## What You'll See

The app demonstrates the complete journey of how an LLM processes a prompt:

1. **Tokenization** — Text splits into tokens using subword tokenization (GPT-2, GPT-4, or GPT-4o)
2. **Token IDs** — Each token maps to unique integer IDs from the vocabulary
3. **Embedding** — Token IDs become high-dimensional vectors (visualized as heatmaps)
4. **Positional Encoding** — Sinusoidal waves add sequence order information (with math formula)
5. **Self-Attention** — Heatmap shows how tokens attend to each other (causal — tokens only look back)
6. **Feed-Forward Layers** — Information flows through transformer blocks
7. **Output Probabilities** — Bar chart shows top-K next token predictions
8. **Token Generation** — Autoregressive loop builds responses token-by-token

Each section has interactive elements, animated visualizations, and explanations suitable for presentation to mixed technical audiences.

## Sections

| Section | Purpose | Key Features |
|---|---|---|
| **Tokenize It!** | Interactive tokenizer playground | Real-time tokenization with the *actually selected* tokenizer, color-coded tokens, whitespace made visible (`␣` `⏎` `⇥`), detailed token breakdown table |
| **Token Anatomy** | Explore tokenization quirks | 8+ pre-built examples (spaces, rare words, code, emoji, URLs), multilingual comparison across 8 languages with live token chips |
| **Inference Pipeline** | Step-by-step LLM process | 8 animated stages with Play/Pause/Next/Previous controls, mathematical formulas, deterministic attention heatmaps |
| **Playground** | Token statistics & cost calculator | Token counter, cost estimator for 5+ models, language comparison charts, context window visualizer |
| **Fake LLM Lab** | Configure a tokenizer, chat with a fake model | Vocab budget simulation, streaming token generation, hidden chat-format tokens, context meter, cost dashboard, "your name in tokens", vocabulary browser |

### Tokenizer Models

The tokenizer selector is **real**: each option loads the actual encoding from `gpt-tokenizer`.

| Model | Encoding | Use Case |
|---|---|---|
| **GPT-2** | r50k_base | GPT-2, original GPT-3 |
| **GPT-4** | cl100k_base | GPT-3.5, GPT-4, GPT-4 Turbo |
| **GPT-4o** | o200k_base | GPT-4o, GPT-4o-mini, o-series (most efficient) |

Sanity check that reproduces the talk deck: with **GPT-2** selected, tokenizing `This is a sample sentence.` yields exactly `[1212, 318, 257, 6291, 6827, 13]`.

## The Fake LLM Lab

A chat with **FakeGPT-µ** — a rule-based engine wearing a neural-network costume. The intelligence is canned; the tokenizer is 100% real. You configure:

- **Encoding** — GPT-2 / GPT-4 / GPT-4o (real BPE, loaded per encoding)
- **Vocabulary budget** — the core knob. Token ids are ordered by merge rank, so keeping only the first *N* entries simulates a tokenizer trained with fewer merges. Shrink it and watch words shatter into amber **SPLIT** fragments and red **BYTE** tokens, live, in your own messages.
- **Model & pricing** — real OpenAI API rates for the cost dashboard
- **Temperature** — simulated reply variety
- **max_tokens** — replies get truncated exactly like a real API (and a tiny vocab makes truncation happen much sooner)
- **Hidden format tokens** — every chat message is wrapped in `<|im_start|>…<|im_end|>` wrappers (GPT-2 has no chat template: the wrapper *words* cost tokens too). Toggle them on/off and see the overhead in context and cost.

The dashboard shows, per message and cumulative: tokens under your config vs. full vocab, the fragmentation penalty (×N), input cost, the context window meter — which **forgets the oldest messages when it fills, with a visible warning** — the running bill, the embedding-table size trade-off (vocab rows × 1536 dims), your name tokenized across budgets, and a browser to peek inside the vocabulary itself.

### Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | Next.js 16 (App Router) | React framework with file-based routing |
| **Styling** | Tailwind CSS v4 | Utility-first CSS, dark theme optimized for presentations |
| **Tokenization** | gpt-tokenizer 3.4 | Client-side BPE (no API keys, works offline) |
| **Animations** | Framer Motion | Step-by-step pipeline animations, transitions |
| **Charts** | Recharts | Probability bar charts, language comparisons |
| **Language** | TypeScript | Type-safe development |

### Key Design Decisions

**Client-Only Tokenization**
- Uses `gpt-tokenizer` (pure JavaScript, no WASM)
- No API keys or server required
- Works offline — perfect for presentations
- Each encoding is imported from `gpt-tokenizer/encoding/{r50k,cl100k,o200k}_base` so the selector genuinely switches vocabularies

**Pre-Computed Mock Data**
- Embeddings, attention matrices, and probabilities are deterministic (seeded hash — no flicker across re-renders)
- Attention is causal and row-normalized, like the real thing
- Math is real (based on GPT-4 concepts) but simplified for visualization

**The Vocabulary-Budget Simulation**
- Tokens with id ≥ budget are re-split into smaller real tokens (whitespace boundaries → halves → single characters → UTF-8 bytes)
- Honest approximation: a real small-vocab tokenizer re-trains its merges; this demo restricts the merge table of the real one
- Special/format tokens are always reserved, like real small models do
- Byte-level fallback mirrors the naive character lookup from the talk deck: 256 "tokens", every byte is a token

**Dark Theme**
- Optimized for projector displays
- High contrast for readability
- Color-coded tokens stand out clearly

## Getting Started

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

**No API keys required** — everything runs client-side!

### 1. Install dependencies

```bash
npm ci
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
   - Show the 5 sections overview

2. **Tokenize It!**
   - Type simple text: "Hello world"
   - Show how it breaks into tokens — point out the `␣` markers: spaces are part of tokens!
   - Switch between GPT-2 / GPT-4 / GPT-4o — the IDs really change now
   - Reproduce the deck's example: GPT-2 + "This is a sample sentence." → `[1212, 318, 257, 6291, 6827, 13]`

3. **Token Anatomy**
   - Click examples to show tokenization quirks:
     - Spaces matter → "Hello" vs " Hello"
     - Rare words fragment → "antidisestablishmentarianism"
     - Code is dense → fibonacci function
   - Show multilingual comparison → Chinese uses more tokens than English
   - Explain: "More tokens = higher cost = slower response"

4. **Inference Pipeline** — Main demo
   - Click "Play" or step through manually
   - Pause at each stage to explain:
     - Step 1-2: Tokenization + IDs (live, with the selected tokenizer)
     - Step 3: "Tokens become vectors" — deterministic embedding table
     - Step 4: "Models have no sense of order" — sinusoidal waves + formula
     - Step 5: "Self-attention" — causal heatmap, "tokens only look back"
     - Step 6: "Feed-forward layers" — transformer architecture
     - Step 7: "Model predicts next token" — click a bar to select it
     - Step 8: "And we repeat!" — generate tokens in a loop
   - Have the audience click "Generate Next Token" a few times

5. **Playground**
   - Show token counter for audience questions
   - Show cost calculator: "This is why we pay attention to token count!"

6. **Fake LLM Lab** — The closer
   - Set the user's name and let them say hi — the reply streams token-by-token
   - Ask "how many tokens?" — the reply contains the real count
   - Drag the vocabulary budget down to 1,000, then 256:
     - The same words now shatter into fragments and bytes
     - Replies get truncated by max_tokens
     - The context meter climbs, then "forgets" messages
     - The bill multiplies
   - Toggle "Hidden format tokens" off/on: "you never typed `<|im_start|>`, but you pay for it"
   - Point at the embedding-table readout: "vocab size is memory vs. tokens-per-sentence — that's the whole trade-off"

### Presenter Tips

- **Interactive**: Ask the audience what they think will happen before clicking
- **Relatable**: Use questions from the audience in the tokenizer
- **Personal**: Put a volunteer's name in the Fake LLM Lab and shrink the budget
- **Math-Friendly**: Don't skip the math — show the formulas and explain visually
- **Cost-Aware**: Emphasize tokenization impact on API costs
- **Repetition**: Key concepts (tokens ≠ words) appear in every section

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
npm ci
npm run build
```

### Tokenization not working?

- Ensure `gpt-tokenizer` is installed
- Check browser console for errors
- Try a different browser (Chrome/Edge recommended)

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

### Cost Calculator Logic

```javascript
Input Cost = (Input Tokens / 1,000,000) × Input Price per 1M
Output Cost = (Output Tokens / 1,000,000) × Output Price per 1M
Total = Input Cost + Output Cost
```

Pricing based on real OpenAI API rates (as of 2025).

### Chat Format Overhead (Fake LLM Lab)

What the API actually receives for `hi` (cl100k, simplified ChatML):

```
<|im_start|>user\nhi<|im_end|>\n<|im_start|>assistant\n
```

Those wrapper tokens are counted in context windows and billed — even though you never typed them. GPT-2 had no chat template, so developers wrote `User:` / `Assistant:` as plain text — those words cost tokens too.

## Future Enhancements (Optional)

- Mini BPE trainer (train a tokenizer from scratch on your own corpus, merge by merge)
- More tokenizer models (BERT, LLaMA)
- Save/export tokenization results
- Include more examples (markdown, JSON)

## Learning Resources

- [OpenAI Tokenizer](https://platform.openai.com/tokenizer) — Official tokenizer tool
- [Understanding Transformers](https://jalammar.github.io/illustrated-transformer/) — Jay Alammar's guide
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) — Original transformer paper
- [gpt-tokenizer playground](https://gpt-tokenizer.dev/) — The tokenizer library this demo uses

---

**Built with Next.js 16 + TypeScript | Powered by gpt-tokenizer | Designed for live tech talks**

import { seededUnit } from "@/lib/mock-data";

export interface ReplyContext {
  name: string;
  /** User message token count under the configured budget. */
  tokens: number;
  /** User message token count with the full vocabulary. */
  fullTokens: number;
  chars: number;
  ratio: string;
  encodingLabel: string;
  vocab: number;
  fullVocab: number;
  model: string;
  msgCost: string;
  contextUsed: number;
  contextWindow: number;
  contextPct: string;
}

export interface GeneratedReply {
  reply: string;
  intent: string;
}

interface Intent {
  name: string;
  pattern: RegExp;
  variants: string[];
}

const INTENTS: Intent[] = [
  {
    name: "greeting",
    pattern:
      /\b(hi|hello|hey|hola|buenas|buenos\s*dias|buenas\s*tardes|good\s*(morning|afternoon|evening)|que\s*tal|what'?s\s*up|howdy)\b/i,
    variants: [
      "Hey{name}! Before I answer: your greeting just cost {tokens} tokens under my current tokenizer. Every word you type takes a trip through it.",
      "Hello{name}! Fun fact — the tokenizer turned that into {tokens} tokens. I never saw letters, only token ids.",
    ],
  },
  {
    name: "token-count",
    pattern:
      /(how\s*many|cuantos|cuántos|count|dime|cuales|cuáles).*(token)|token.*(count|cuantos|cuántos|son)|cuantos\s*tokens|how\s*many\s*tokens/i,
    variants: [
      "Your message is {tokens} tokens under my current vocabulary budget of {vocab} — and would be {fullTokens} with the full {fullVocab}-token vocabulary. Same words, different bill.",
      "I counted {tokens} tokens for that ({chars} characters, so {ratio} chars per token). The tokenizer decides the bill, not the words.",
    ],
  },
  {
    name: "cost",
    pattern: /\b(cost|price|precio|costo|costar|expensive|caro|cara|money|dollar|dolares|dólares|usd|bill|factura)\b/i,
    variants: [
      "At {model} rates, your last message costs about {msgCost} to process. Multiply by every message, every user, every day — that's why token efficiency is a business topic, not a detail.",
      "Your message: {msgCost}. Sounds tiny? It's per token, per message, per user. Shrink my vocabulary budget and watch the same words get more expensive.",
    ],
  },
  {
    name: "context",
    pattern:
      /\b(context|window|ventana|memory|memoria|remember|recuerd|forget|forgot|olvid|olvidad|limite|l[ií]mite)\b/i,
    variants: [
      "I hold {contextWindow} tokens of context. This conversation is at {contextUsed} ({contextPct}). When it fills, the oldest messages get dropped — ask me something early on later and see.",
      "Context window: {contextWindow} tokens. We're using {contextUsed}. A small vocabulary makes conversations fill it faster — more tokens per word means less remembered.",
    ],
  },
  {
    name: "identity",
    pattern:
      /\b(what\s*are\s*you|who\s*are\s*you|are\s*you\s*(real|human|alive|a\s*robot)|que\s*eres|quien\s*eres|qui[eé]n\s*eres|eres\s*real|fake|fake|bot|chatgpt|gpt)\b/i,
    variants: [
      "I'm a fake LLM — a handful of if-statements wearing a neural network costume. But my tokenizer is 100% real: every token count, cost and context number you see is what a real model would experience.",
      "No neural networks were harmed in this reply. The 'intelligence' is canned; the tokenization math is real. That's the point: you don't need a brain to be billed by the tokenizer.",
    ],
  },
  {
    name: "vocabulary",
    pattern:
      /\b(vocab|vocabulary|vocabulario|merge|merges|budget|presupuesto|bpe|subword|subpalabra|r50k|cl100k|o200k|byte)\b/i,
    variants: [
      "My vocabulary budget is {vocab} of {fullVocab} possible tokens. Anything above the budget gets smashed into smaller fragments — look for the amber SPLIT and red BYTE chips in my replies.",
      "I keep {vocab} tokens out of {fullVocab}. Each one is a row in my embedding table — that's the trade-off: fewer tokens means cheaper embeddings but more tokens per sentence.",
    ],
  },
  {
    name: "name",
    pattern: /\b(my\s*name|me\s*llamo|nombre|who\s*am\s*i|quien\s*soy|qui[eé]n\s*soy|remember\s*my\s*name|recuerdas?\s*mi\s*nombre)\b/i,
    variants: [
      "Your name is{name} — and here's the fun part: names often shatter into pieces. Check the 'Your name in tokens' panel to see yours split across vocab budgets.",
    ],
  },
  {
    name: "thanks",
    pattern: /\b(thanks|thank\s*you|gracias|thx|ty)\b/i,
    variants: [
      "You're welcome! That message was {tokens} tokens of pure kindness.",
      "De nada! Fun fact: 'gracias' costs fewer tokens than 'thank you very much' in most tokenizers.",
    ],
  },
  {
    name: "help",
    pattern: /\b(help|ayuda|what\s*can\s*you\s*do|que\s*puedes\s*hacer|qu[eé]\s*puedes\s*hacer|instructions|instrucciones)\b/i,
    variants: [
      "Try me: ask 'how many tokens?', 'what does it cost?', or 'do you remember me?'. Then shrink my vocabulary budget in the left panel and ask again — watch the same words shatter into fragments.",
      "Talk to me about tokens, cost, context or vocabulary. Then play with my tokenizer configuration on the left — the chat, the stats and the bill all change together.",
    ],
  },
  {
    name: "farewell",
    pattern: /\b(bye|adios|adiós|goodbye|see\s*you|nos\s*vemos|hasta\s*luego|chao|ciao)\b/i,
    variants: [
      "Goodbye{name}! You just paid {tokens} tokens to say that. In the token economy, even farewells have a price.",
      "Hasta la vista! That farewell cost you {tokens} tokens. See you in the context window.",
    ],
  },
];

const FALLBACK_VARIANTS = [
  "Interesting! That message was {tokens} tokens under my current config ({chars} characters). With the full vocabulary it would be {fullTokens}. Ask me about tokens, cost, context or vocabulary.",
  "I'm a simple fake, but my tokenizer isn't: your message became {tokens} tokens. Try asking 'how many tokens?' or shrink my vocab budget and watch the fragments appear.",
  "Noted! {chars} characters in, {tokens} tokens out. Every character you typed passed through my vocabulary of {vocab} entries before I could 'read' it.",
];

function fill(template: string, ctx: ReplyContext): string {
  return template
    .replace(/\{name\}/g, ctx.name ? ` ${ctx.name}` : "")
    .replace(/\{tokens\}/g, String(ctx.tokens))
    .replace(/\{fullTokens\}/g, String(ctx.fullTokens))
    .replace(/\{chars\}/g, String(ctx.chars))
    .replace(/\{ratio\}/g, ctx.ratio)
    .replace(/\{encodingLabel\}/g, ctx.encodingLabel)
    .replace(/\{vocab\}/g, ctx.vocab.toLocaleString("en-US"))
    .replace(/\{fullVocab\}/g, ctx.fullVocab.toLocaleString("en-US"))
    .replace(/\{model\}/g, ctx.model)
    .replace(/\{msgCost\}/g, ctx.msgCost)
    .replace(/\{contextUsed\}/g, ctx.contextUsed.toLocaleString("en-US"))
    .replace(/\{contextWindow\}/g, ctx.contextWindow.toLocaleString("en-US"))
    .replace(/\{contextPct\}/g, ctx.contextPct);
}

/** Deterministic string hash for seeding variety. */
function hashString(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Generate a rule-based reply for the fake LLM.
 * Temperature is simulated: 0 always picks the first variant,
 * higher values introduce (deterministic) variety.
 */
export function generateReply(
  text: string,
  ctx: ReplyContext,
  temperature: number,
  messageIndex: number
): GeneratedReply {
  const matched = INTENTS.find((intent) => intent.pattern.test(text));

  let variants: string[];
  let intent: string;

  if (matched) {
    intent = matched.name;
    if (matched.name === "name" && !ctx.name) {
      // No name configured — answer honestly instead of a blank.
      variants = [
        "I don't know your name yet — type it in the 'Your name' box in the left panel. Then I'll show you how it shatters into tokens.",
      ];
    } else {
      variants = matched.variants;
    }
  } else {
    intent = "fallback";
    variants = FALLBACK_VARIANTS;
  }

  const roll = seededUnit(hashString(text) + messageIndex, 17);
  let index = 0;
  if (temperature >= 0.15 && variants.length > 1) {
    index = Math.floor(roll * variants.length);
  }
  if (index >= variants.length) index = 0;

  return { reply: fill(variants[index], ctx), intent };
}

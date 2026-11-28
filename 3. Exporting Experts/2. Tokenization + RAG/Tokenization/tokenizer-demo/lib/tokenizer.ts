import {
  encode as encodeGpt2,
  decode as decodeGpt2,
  vocabularySize as reportedVocabGpt2,
} from "gpt-tokenizer/encoding/r50k_base";
import {
  encode as encodeCl100k,
  decode as decodeCl100k,
  vocabularySize as reportedVocabCl100k,
} from "gpt-tokenizer/encoding/cl100k_base";
import {
  encode as encodeO200k,
  decode as decodeO200k,
  vocabularySize as reportedVocabO200k,
} from "gpt-tokenizer/encoding/o200k_base";

export type TokenizerType = "gpt2" | "cl100k_base" | "o200k_base";

export interface TokenInfo {
  token: string;
  id: number;
  byteLength: number;
}

export interface SpecialTokenOptions {
  allowedSpecial?: "all";
}

export interface EncodingDef {
  key: TokenizerType;
  label: string;
  shortLabel: string;
  description: string;
  models: string;
  /** Vocab size as reported by the library (includes trailing special tokens). */
  reportedVocabSize: number;
  /** Highest id that decode() handles reliably, + 1. Use as the vocab budget ceiling. */
  usableVocabSize: number;
  encode: (text: string, options?: SpecialTokenOptions) => number[];
  decode: (tokens: number[]) => string;
}

function maxDecodableId(
  decode: (tokens: number[]) => string,
  reportedVocabSize: number
): number {
  // Special tokens sit at the top of the id space and make decode() throw.
  // Scan down at most 64 slots to find the highest ordinary token id.
  for (
    let id = reportedVocabSize - 1;
    id >= Math.max(0, reportedVocabSize - 64);
    id--
  ) {
    try {
      decode([id]);
      return id;
    } catch {
      continue;
    }
  }
  return reportedVocabSize - 1;
}

/**
 * By default gpt-tokenizer throws when the text contains special-token
 * strings like . Instead of crashing the UI, treat them
 * as real special tokens (what a real API would do).
 */
function safeEncode(
  encode: (text: string, options?: SpecialTokenOptions) => number[],
  text: string,
  options?: SpecialTokenOptions
): number[] {
  try {
    return encode(text, options);
  } catch {
    return encode(text, { ...options, allowedSpecial: "all" });
  }
}

export const ENCODINGS: Record<TokenizerType, EncodingDef> = {
  gpt2: {
    key: "gpt2",
    label: "GPT-2 (r50k)",
    shortLabel: "GPT-2",
    description: "Used by GPT-2 and the original GPT-3",
    models: "GPT-2, GPT-3 (davinci)",
    reportedVocabSize: reportedVocabGpt2,
    usableVocabSize: maxDecodableId(decodeGpt2, reportedVocabGpt2) + 1,
    encode: (text, options) => safeEncode(encodeGpt2, text, options),
    decode: (tokens) => decodeGpt2(tokens),
  },
  cl100k_base: {
    key: "cl100k_base",
    label: "GPT-4 (cl100k)",
    shortLabel: "GPT-4",
    description: "Used by GPT-3.5 and GPT-4",
    models: "GPT-3.5, GPT-4, GPT-4 Turbo",
    reportedVocabSize: reportedVocabCl100k,
    usableVocabSize: maxDecodableId(decodeCl100k, reportedVocabCl100k) + 1,
    encode: (text, options) => safeEncode(encodeCl100k, text, options),
    decode: (tokens) => decodeCl100k(tokens),
  },
  o200k_base: {
    key: "o200k_base",
    label: "GPT-4o (o200k)",
    shortLabel: "GPT-4o",
    description: "Used by GPT-4o and newer models (most efficient)",
    models: "GPT-4o, GPT-4o-mini, o-series",
    reportedVocabSize: reportedVocabO200k,
    usableVocabSize: maxDecodableId(decodeO200k, reportedVocabO200k) + 1,
    encode: (text, options) => safeEncode(encodeO200k, text, options),
    decode: (tokens) => decodeO200k(tokens),
  },
};

export const TOKENIZER_ORDER: TokenizerType[] = ["gpt2", "cl100k_base", "o200k_base"];

export function getEncoding(encoding: TokenizerType = "cl100k_base"): EncodingDef {
  return ENCODINGS[encoding];
}

export function encodeTokens(
  text: string,
  encoding: TokenizerType = "cl100k_base"
): number[] {
  return ENCODINGS[encoding].encode(text);
}

export function decodeTokens(
  tokens: number[],
  encoding: TokenizerType = "cl100k_base"
): string {
  return ENCODINGS[encoding].decode(tokens);
}

/**
 * Decode a single token id for display; special/unknown ids return a
 * placeholder. A token holding a partial UTF-8 byte sequence decodes to "".
 */
export function decodeTokenText(
  id: number,
  encoding: TokenizerType = "cl100k_base"
): string {
  try {
    return ENCODINGS[encoding].decode([id]);
  } catch {
    return "\uFFFD";
  }
}

/** Isolated single-token decode for arbitrary ids (e.g. vocabulary browsing). */
export function decodeTokenTextIsolated(
  id: number,
  encoding: TokenizerType = "cl100k_base"
): string {
  return decodeTokenText(id, encoding);
}

export function tokenizeWithInfo(
  text: string,
  encoding: TokenizerType = "cl100k_base"
): TokenInfo[] {
  const ids = ENCODINGS[encoding].encode(text);

  return ids.map((id) => {
    const tokenText = decodeTokenText(id, encoding);
    const byteLength = new TextEncoder().encode(tokenText).length;
    // Multi-byte characters are split across byte-level tokens: the fragment
    // tokens decode to "" (no complete character). Show a visible placeholder
    // instead of a blank chip.
    return { token: tokenText === "" ? "\u00B7" : tokenText, id, byteLength };
  });
}

/** Make whitespace inside tokens visible: spaces, newlines and tabs. */
export function visualizeToken(token: string): string {
  return token
    .replace(/ /g, "\u2423")
    .replace(/\r/g, "\u23CE")
    .replace(/\n/g, "\u23CE")
    .replace(/\t/g, "\u21E5");
}

export function getCharCount(text: string): number {
  return [...text].length;
}

export function getTokenCount(
  text: string,
  encoding: TokenizerType = "cl100k_base"
): number {
  return encodeTokens(text, encoding).length;
}

import { encode, decode } from "gpt-tokenizer";

export type TokenizerType = "gpt2" | "cl100k_base" | "o200k_base";

export interface TokenInfo {
  token: string;
  id: number;
  byteLength: number;
}

export function encodeTokens(text: string, encoding: TokenizerType = "cl100k_base"): number[] {
  return encode(text, undefined);
}

export function decodeTokens(tokens: number[], encoding: TokenizerType = "cl100k_base"): string {
  return decode(tokens);
}

export function tokenizeWithInfo(text: string, encoding: TokenizerType = "cl100k_base"): TokenInfo[] {
  const tokens = encodeTokens(text, encoding);

  return tokens.map((id) => {
    const tokenText = decodeTokens([id], encoding);
    const byteLength = new TextEncoder().encode(tokenText).length;

    return {
      token: tokenText,
      id,
      byteLength,
    };
  });
}

export function getCharCount(text: string): number {
  return [...text].length;
}

export function getTokenCount(text: string, encoding: TokenizerType = "cl100k_base"): number {
  return encodeTokens(text, encoding).length;
}
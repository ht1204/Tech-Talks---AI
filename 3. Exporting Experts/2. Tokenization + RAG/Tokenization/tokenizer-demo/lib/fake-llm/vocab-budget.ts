import { ENCODINGS, type TokenizerType } from "@/lib/tokenizer";

export type BudgetTokenTone = "normal" | "split" | "byte";

export interface BudgetTokenInfo {
  /** Raw token text. */
  token: string;
  /** Real vocabulary id. Byte-level fallback tokens use synthetic negative ids. */
  id: number;
  byteLength: number;
  /** "normal" = real token, "split" = fragment of a dropped token, "byte" = byte-level fallback. */
  tone: BudgetTokenTone;
  /** Optional display override for the id slot (hex byte value). */
  idLabel?: string;
}

export interface BudgetStats {
  budget: number;
  full: number;
  keptPct: number;
  dropped: number;
}

export function budgetStats(encoding: TokenizerType, budget: number): BudgetStats {
  const full = ENCODINGS[encoding].usableVocabSize;
  const clamped = Math.min(budget, full);
  return {
    budget: clamped,
    full,
    keptPct: full > 0 ? (clamped / full) * 100 : 100,
    dropped: Math.max(0, full - clamped),
  };
}

function byteDisplay(byte: number): string {
  return byte >= 33 && byte <= 126 ? String.fromCharCode(byte) : "·";
}

function byteToken(byte: number): BudgetTokenInfo {
  return {
    token: byteDisplay(byte),
    id: -(byte + 1), // synthetic id: negative, unique per byte
    byteLength: 1,
    tone: "byte",
    idLabel: `0x${byte.toString(16).padStart(2, "0").toUpperCase()}`,
  };
}

/**
 * Build a token from an already-attributed text piece. Do NOT re-decode here:
 * re-decoding consumes the tokenizer's internal streaming state twice and
 * corrupts attribution of partial-UTF-8 tokens (emoji split across ids).
 */
function tokenFromPiece(id: number, piece: string, tone: BudgetTokenTone): BudgetTokenInfo {
  return {
    token: piece === "" ? "·" : piece,
    id,
    byteLength: new TextEncoder().encode(piece).length,
    tone,
  };
}

interface TokenPiece {
  id: number;
  piece: string;
}

interface TokenGroup {
  /** Consecutive tokens that together form complete character(s). */
  members: TokenPiece[];
  /** The character text this group decodes to. */
  text: string;
}

/**
 * Attribute text to tokens by decoding ids one-by-one, IN SEQUENCE.
 *
 * Some tokens hold PARTIAL UTF-8 sequences (e.g. the first 3 bytes of an
 * emoji) and decode to "" on their own. gpt-tokenizer's internal decoder
 * streams across calls, so decoding ids sequentially in order attributes
 * each completed character to the token that completes it.
 */
function attributePieces(ids: number[], encoding: TokenizerType): TokenPiece[] {
  const enc = ENCODINGS[encoding];
  return ids.map((id) => {
    try {
      return { id, piece: enc.decode([id]) };
    } catch {
      return { id, piece: "\uFFFD" };
    }
  });
}

function groupPieces(pieces: TokenPiece[]): TokenGroup[] {
  const groups: TokenGroup[] = [];
  let fragments: TokenPiece[] = [];

  for (const token of pieces) {
    if (token.piece === "" || token.piece === "\uFFFD") {
      // Pending byte-fragment — attach to the next completing token.
      fragments.push(token);
    } else {
      groups.push({ members: [...fragments, token], text: token.piece });
      fragments = [];
    }
  }
  if (fragments.length > 0) {
    // Trailing incomplete fragments (only possible for invalid input).
    const last = groups.pop();
    if (last) {
      groups.push({ members: [...last.members, ...fragments], text: last.text });
    } else {
      groups.push({ members: fragments, text: "" });
    }
  }
  return groups;
}

/**
 * Split a token group's text into smaller real tokens that fit inside the
 * budget. Recursion order: whitespace boundaries, then halves, then single
 * characters. Single characters that don't fit fall back to UTF-8 bytes —
 * mirroring what a freshly-trained small-vocab tokenizer (or a character
 * lookup) would do. All length checks are code-point aware so emoji are
 * never split into invalid surrogate halves.
 */
function splitPiece(
  piece: string,
  encoding: TokenizerType,
  budget: number,
  out: BudgetTokenInfo[]
): void {
  if (piece === "") return;

  const ids = ENCODINGS[encoding].encode(piece);

  // Does the whole piece already decompose into tokens inside the budget?
  if (ids.length > 0 && ids.every((id) => id < budget)) {
    const pieces = attributePieces(ids, encoding);
    for (const { id, piece: text } of pieces) {
      out.push(tokenFromPiece(id, text, "split"));
    }
    return;
  }

  const codePoints = [...piece];
  if (codePoints.length === 1) {
    // Base case: single character that doesn't fit → its UTF-8 bytes.
    const bytes = new TextEncoder().encode(piece);
    for (const b of bytes) out.push(byteToken(b));
    return;
  }

  if (/\s/.test(piece) && piece.trim() !== "") {
    // Split at whitespace boundaries, keeping the whitespace as its own piece.
    const parts = piece.split(/(\s+)/).filter((p) => p !== "");
    for (const part of parts) splitPiece(part, encoding, budget, out);
    return;
  }

  // No whitespace to help — split in half and keep going.
  const mid = Math.ceil(codePoints.length / 2);
  splitPiece(codePoints.slice(0, mid).join(""), encoding, budget, out);
  splitPiece(codePoints.slice(mid).join(""), encoding, budget, out);
}

/**
 * Simulate a tokenizer that kept only the first `budget` vocabulary entries.
 *
 * In these BPE vocabularies, ids are ordered by merge rank, so dropping ids
 * above the budget approximates a tokenizer trained with fewer merges.
 * Token groups with any id >= budget are re-split into smaller real tokens
 * (marked "split"), down to byte-level fallback (marked "byte"). Groups whose
 * ids all fit are kept exactly as the real tokenizer produced them.
 */
export function encodeWithVocabBudget(
  text: string,
  encoding: TokenizerType,
  budget: number
): BudgetTokenInfo[] {
  const enc = ENCODINGS[encoding];
  const full = enc.usableVocabSize;
  const clampedBudget = Math.min(budget, full);
  const ids = enc.encode(text);

  const pieces = attributePieces(ids, encoding);

  // Fast path: full budget behaves exactly like the real tokenizer.
  if (clampedBudget >= full) {
    return pieces.map(({ id, piece }) => tokenFromPiece(id, piece, "normal"));
  }

  const out: BudgetTokenInfo[] = [];
  for (const group of groupPieces(pieces)) {
    if (group.members.every(({ id }) => id < clampedBudget)) {
      for (const { id, piece } of group.members) {
        out.push(tokenFromPiece(id, piece, "normal"));
      }
    } else {
      // At least one id is above the budget — the group's text must be
      // re-split into whatever survives inside the budget.
      splitPiece(group.text, encoding, clampedBudget, out);
    }
  }
  return out;
}

/** Extra tokens caused by fragmentation: (word-fragments) minus (actual words). */
export function countExtraFragments(tokens: BudgetTokenInfo[]): number {
  let words = 0;
  let fragments = 0;
  let inWord = false;
  for (const t of tokens) {
    const isWordChar = /\S/.test(t.token);
    if (!isWordChar) {
      inWord = false;
      continue;
    }
    if (!inWord) {
      words += 1;
      inWord = true;
    }
    fragments += 1;
  }
  return Math.max(0, fragments - words);
}

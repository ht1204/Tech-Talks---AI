import { getTokenColor } from "@/lib/colors";
import { visualizeToken } from "@/lib/tokenizer";

export type TokenChipTone = "normal" | "split" | "byte";

export interface TokenChipProps {
  token: string;
  id: number;
  byteLength: number;
  /** Visual variant: "split" marks re-split fragments, "byte" marks byte-level fallback tokens. */
  tone?: TokenChipTone;
  /** Optional override for the id label (e.g. hex byte value). */
  idLabel?: string;
}

const TONE_STYLES: Record<TokenChipTone, string> = {
  normal: "border-gray-700",
  split: "border-amber-500 border-2",
  byte: "border-red-500 border-2",
};

const TONE_BADGES: Record<TokenChipTone, string | null> = {
  normal: null,
  split: "SPLIT",
  byte: "BYTE",
};

export default function TokenChip({
  token,
  id,
  byteLength,
  tone = "normal",
  idLabel,
}: TokenChipProps) {
  const colorClass = getTokenColor(id);
  const displayToken = visualizeToken(token);
  const badge = TONE_BADGES[tone];

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 m-1 rounded-md border text-sm font-mono cursor-pointer hover:scale-105 hover:shadow-lg transition-transform ${colorClass} bg-opacity-20 ${TONE_STYLES[tone]}`}
      title={`Token ID: ${id} | Bytes: ${byteLength}`}
    >
      <span className="opacity-75 text-xs font-sans">{idLabel ?? id}</span>
      <span className="font-semibold">{displayToken}</span>
      {badge && (
        <span
          className={`text-[10px] font-bold px-1 rounded ${
            tone === "byte" ? "bg-red-500/30 text-red-300" : "bg-amber-500/30 text-amber-300"
          }`}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

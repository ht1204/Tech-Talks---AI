export const TOKEN_COLORS = [
  "bg-blue-500",
  "bg-purple-500",
  "bg-green-500",
  "bg-yellow-500",
  "bg-red-500",
  "bg-pink-500",
  "bg-indigo-500",
  "bg-orange-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-lime-500",
  "bg-rose-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-sky-500",
];

/**
 * Knuth multiplicative hash instead of `id % 16`: adjacent token ids
 * (which differ by small amounts) are far less likely to collide on a color,
 * while a given token id always keeps the same color.
 */
export function getTokenColor(tokenId: number): string {
  const hashed = (Math.abs(Math.trunc(tokenId)) * 2654435761) >>> 0;
  return TOKEN_COLORS[hashed % TOKEN_COLORS.length];
}

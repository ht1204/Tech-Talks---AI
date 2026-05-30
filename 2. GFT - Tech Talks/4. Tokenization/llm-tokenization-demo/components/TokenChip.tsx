import { getTokenColor } from "@/lib/colors";

export interface TokenChipProps {
  token: string;
  id: number;
  byteLength: number;
}

export default function TokenChip({ token, id, byteLength }: TokenChipProps) {
  const colorClass = getTokenColor(id);
  const displayToken = token === " " ? "␣" : token;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 m-1 rounded-md border border-gray-700 text-sm font-mono cursor-pointer hover:scale-105 hover:shadow-lg transition-transform ${colorClass} bg-opacity-20`}
      title={`Token ID: ${id} | Bytes: ${byteLength}`}
    >
      <span className="opacity-75 text-xs font-sans">{id}</span>
      <span className="font-semibold">{displayToken}</span>
    </div>
  );
}
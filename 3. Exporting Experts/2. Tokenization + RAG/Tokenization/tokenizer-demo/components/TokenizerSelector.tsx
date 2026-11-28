import { ENCODINGS, TOKENIZER_ORDER, type TokenizerType } from "@/lib/tokenizer";

export type { TokenizerType };

export interface TokenizerSelectorProps {
  value: TokenizerType;
  onChange: (value: TokenizerType) => void;
}

export default function TokenizerSelector({ value, onChange }: TokenizerSelectorProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="tokenizer-select" className="text-sm font-medium text-gray-300">
        Tokenizer Model:
      </label>
      <select
        id="tokenizer-select"
        value={value}
        onChange={(e) => onChange(e.target.value as TokenizerType)}
        className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        {TOKENIZER_ORDER.map((key) => {
          const option = ENCODINGS[key];
          return (
            <option key={option.key} value={option.key}>
              {option.label} — {option.description}
            </option>
          );
        })}
      </select>
    </div>
  );
}

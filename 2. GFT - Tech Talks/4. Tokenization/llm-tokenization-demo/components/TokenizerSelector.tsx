export type TokenizerType = "gpt2" | "cl100k_base" | "o200k_base";

export interface TokenizerSelectorProps {
  value: TokenizerType;
  onChange: (value: TokenizerType) => void;
}

const TOKENIZER_OPTIONS: { value: TokenizerType; label: string; description: string }[] = [
  { value: "gpt2", label: "GPT-2 (p50k)", description: "Used by GPT-2, older models" },
  { value: "cl100k_base", label: "GPT-4 (cl100k)", description: "Used by GPT-3.5, GPT-4" },
  { value: "o200k_base", label: "GPT-4o (o200k)", description: "Used by GPT-4o, GPT-4o-mini" },
];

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
        {TOKENIZER_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label} - {option.description}
          </option>
        ))}
      </select>
    </div>
  );
}
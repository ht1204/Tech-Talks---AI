import { visualizeToken, type TokenInfo } from "@/lib/tokenizer";

export interface TokenTableProps {
  tokens: TokenInfo[];
}

export default function TokenTable({ tokens }: TokenTableProps) {
  if (tokens.length === 0) {
    return (
      <div className="text-center text-gray-400 py-8">
        Type something to see token breakdown
      </div>
    );
  }

  const hasWhitespace = tokens.some((t) => /\s/.test(t.token));

  return (
    <div>
      <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Index
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Token
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Token ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Bytes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {tokens.map((token, index) => (
                <tr key={index} className="hover:bg-gray-800/50">
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-300">
                    {index}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-300 font-mono">
                    {visualizeToken(token.token)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-blue-400 font-mono">
                    {token.id}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-300">
                    {token.byteLength}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {hasWhitespace && (
        <p className="text-xs text-gray-500 mt-2">
          Legend: ␣ = space, ⏎ = newline, ⇥ = tab — whitespace is part of tokens!
        </p>
      )}
    </div>
  );
}

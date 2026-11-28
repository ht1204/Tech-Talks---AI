import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-5xl font-bold tracking-tight text-white sm:text-7xl mb-6">
              Understanding How LLMs{" "}
              <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Tokenize Language
              </span>
            </h1>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-12">
              An interactive demonstration of how Large Language Models process text through tokenization,
              embedding, and inference to generate responses.
            </p>
            <div className="flex justify-center gap-4">
              <Link
                href="/tokenize"
                className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors text-lg"
              >
                Start Exploring
              </Link>
              <Link
                href="/pipeline"
                className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg transition-colors text-lg border border-gray-700"
              >
                See The Pipeline
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <Link href="/tokenize" className="group p-6 bg-gray-900 rounded-lg border border-gray-800 hover:border-blue-600 transition-all hover:transform hover:scale-105">
              <div className="text-blue-400 text-4xl mb-4">🔤</div>
              <h3 className="text-xl font-semibold text-white mb-2">Tokenize It!</h3>
              <p className="text-gray-400">Interactive tokenizer. See how text breaks into tokens in real-time.</p>
            </Link>

            <Link href="/anatomy" className="group p-6 bg-gray-900 rounded-lg border border-gray-800 hover:border-purple-600 transition-all hover:transform hover:scale-105">
              <div className="text-purple-400 text-4xl mb-4">🔬</div>
              <h3 className="text-xl font-semibold text-white mb-2">Token Anatomy</h3>
              <p className="text-gray-400">Explore tokenization quirks. Learn why tokens behave the way they do.</p>
            </Link>

            <Link href="/pipeline" className="group p-6 bg-gray-900 rounded-lg border border-gray-800 hover:border-green-600 transition-all hover:transform hover:scale-105">
              <div className="text-green-400 text-4xl mb-4">⚙️</div>
              <h3 className="text-xl font-semibold text-white mb-2">Inference Pipeline</h3>
              <p className="text-gray-400">Step-by-step animation of the entire LLM inference process.</p>
            </Link>

            <Link href="/playground" className="group p-6 bg-gray-900 rounded-lg border border-gray-800 hover:border-orange-600 transition-all hover:transform hover:scale-105">
              <div className="text-orange-400 text-4xl mb-4">📊</div>
              <h3 className="text-xl font-semibold text-white mb-2">Playground</h3>
              <p className="text-gray-400">Token statistics, cost calculator, and language comparisons.</p>
            </Link>

            <Link href="/fake-llm" className="group p-6 bg-gray-900 rounded-lg border border-gray-800 hover:border-red-600 transition-all hover:transform hover:scale-105">
              <div className="text-red-400 text-4xl mb-4">🤖</div>
              <h3 className="text-xl font-semibold text-white mb-2">Fake LLM Lab</h3>
              <p className="text-gray-400">Chat with a fake model whose tokenizer YOU configure. Watch words shatter, costs climb and context fill.</p>
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Why Tokenization Matters</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-gray-900 rounded-lg border border-gray-800">
              <div className="text-2xl mb-3">💰</div>
              <h3 className="text-xl font-semibold text-white mb-2">Cost & Efficiency</h3>
              <p className="text-gray-400">
                LLM APIs charge per token. Efficient tokenization = lower costs and faster responses.
              </p>
            </div>

            <div className="p-6 bg-gray-900 rounded-lg border border-gray-800">
              <div className="text-2xl mb-3">🧠</div>
              <h3 className="text-xl font-semibold text-white mb-2">Model Understanding</h3>
              <p className="text-gray-400">
                Tokenization is the first step in how LLMs understand and process human language.
              </p>
            </div>

            <div className="p-6 bg-gray-900 rounded-lg border border-gray-800">
              <div className="text-2xl mb-3">🌍</div>
              <h3 className="text-xl font-semibold text-white mb-2">Multilingual Challenges</h3>
              <p className="text-gray-400">
                Different languages have vastly different tokenization patterns and costs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
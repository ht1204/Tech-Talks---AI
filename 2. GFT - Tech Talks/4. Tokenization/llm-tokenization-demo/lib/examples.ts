export interface TokenExample {
  title: string;
  description: string;
  text: string;
  category: string;
}

export const TOKEN_EXAMPLES: TokenExample[] = [
  {
    title: "Spaces Matter",
    description: "Leading spaces create different tokens than no space. This is why prompt engineering is crucial!",
    text: "Hello world",
    category: "spaces",
  },
  {
    title: "Case Sensitivity",
    description: "Uppercase and lowercase letters are different tokens",
    text: "Hello hello HELLO",
    category: "case",
  },
  {
    title: "Rare Words",
    description: "Long or uncommon words get broken into multiple sub-word tokens",
    text: "antidisestablishmentarianism",
    category: "rare-words",
  },
  {
    title: "Numbers",
    description: "Numbers can be single tokens or get fragmented based on length",
    text: "42 3.14159265358979",
    category: "numbers",
  },
  {
    title: "Code",
    description: "Programming code has different tokenization patterns than natural language",
    text: "function fibonacci(n) { return n <= 1 ? n : fib(n-1) + fib(n-2); }",
    category: "code",
  },
  {
    title: "Punctuation",
    description: "Punctuation marks are separate tokens and affect context",
    text: "Hello! How are you? I'm fine.",
    category: "punctuation",
  },
  {
    title: "Special Characters",
    description: "Special characters and emoji can be complex tokens",
    text: "😊👨‍👩‍👧‍👦🚀",
    category: "special",
  },
  {
    title: "URLs",
    description: "URLs get tokenized in a way that may surprise you",
    text: "https://example.com/path/to/resource",
    category: "urls",
  },
];

export const MULTILINGUAL_EXAMPLES = [
  {
    language: "English",
    text: "Hello, how are you today?",
  },
  {
    language: "Spanish",
    text: "Hola, ¿cómo estás hoy?",
  },
  {
    language: "French",
    text: "Bonjour, comment allez-vous aujourd'hui?",
  },
  {
    language: "German",
    text: "Hallo, wie geht es dir heute?",
  },
  {
    language: "Chinese (Simplified)",
    text: "你好，今天过得怎么样？",
  },
  {
    language: "Japanese",
    text: "こんにちは、今日はいかがですか？",
  },
  {
    language: "Arabic",
    text: "مرحبا، كيف حالك اليوم؟",
  },
  {
    language: "Russian",
    text: "Привет, как дела сегодня?",
  },
];
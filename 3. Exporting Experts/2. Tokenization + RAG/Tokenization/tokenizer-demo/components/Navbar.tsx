"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/tokenize", label: "Tokenize It!" },
  { href: "/anatomy", label: "Token Anatomy" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/playground", label: "Playground" },
  { href: "/fake-llm", label: "Fake LLM Lab" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <Link
            href="/"
            className="text-base sm:text-lg font-bold text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
          >
            Tokenizer Demo
          </Link>
          <div
            className="flex space-x-1 overflow-x-auto"
            style={{ scrollbarWidth: "thin" }}
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}

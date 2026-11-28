import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["recharts", "framer-motion"],
  },
  serverExternalPackages: ["gpt-tokenizer"],
};

export default nextConfig;

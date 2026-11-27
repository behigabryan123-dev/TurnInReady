import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse and mammoth use Node-specific/native internals; keep them external
  // so Vercel's serverless runtime resolves them from node_modules instead of
  // bundling them into the route (a bundled pdfjs-dist crashes on cold start).
  serverExternalPackages: ["pdf-parse", "mammoth"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse and mammoth use Node-specific/native internals; keep them external
  // so Vercel's serverless runtime resolves them from node_modules instead of
  // bundling them into the route (a bundled pdfjs-dist crashes on cold start).
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas", "mammoth"],
  // Ensure the native canvas binaries and pdfjs worker are traced into this
  // route's serverless bundle; they are loaded by pdf-parse/worker at runtime.
  outputFileTracingIncludes: {
    "/api/assignments/extract": [
      "node_modules/pdf-parse/**/*",
      "node_modules/pdfjs-dist/**/*",
      "node_modules/@napi-rs/canvas*/**/*",
    ],
  },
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

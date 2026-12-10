import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The Agent SDK starts Claude Code as a native binary that it finds in its
  // per-platform package at run time (#48). Bundled, that lookup cannot
  // work, so the SDK is loaded from node_modules instead.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  // Next.js does not trace that binary, so it is added to the one route that
  // runs the digest. Next.js matches these keys as "contains", so the route
  // lives at a path no other route contains, and the project page and the
  // dashboard stay small. Only the linux-x64 glibc build is listed, the one
  // npm installs on Vercel. It is about 414 MB, over the standard 250 MB
  // limit, so it needs Vercel's Large functions
  // (VERCEL_SUPPORT_LARGE_FUNCTIONS=1).
  outputFileTracingIncludes: {
    "/api/digest/\\[projectId\\]": [
      "./node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/**/*",
    ],
  },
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

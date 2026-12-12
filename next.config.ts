import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The Agent SDK starts Claude Code as a native binary that it finds in its
  // per-platform package at run time (#48). Bundled, that lookup cannot
  // work, so the SDK is loaded from node_modules instead.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  // No page may be shown inside another site's frame (#43). Otherwise a site
  // could lay /auth/reset under a fake button and get a visitor to press
  // "Continue" for the attacker's own reset link. X-Frame-Options is for
  // older browsers; frame-ancestors is the current form.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
  // Next.js does not trace that binary, so it is added to the one route that
  // runs the digest. Next.js matches these keys as "contains", so the route
  // lives at a path no other route contains, and the project page and the
  // dashboard stay small. Only the linux-x64 glibc build is listed, the one
  // npm installs on Vercel. It is about 414 MB, over the standard 250 MB
  // limit, so it is added only when Vercel's Large functions are switched
  // on (VERCEL_SUPPORT_LARGE_FUNCTIONS=1 at build time). Without the
  // variable the build leaves the binary out and cannot fail on its size;
  // the digest then says it is not available, and nothing is counted.
  // Production stays without the variable until a Preview deploy proves the
  // digest works with it.
  outputFileTracingIncludes:
    process.env.VERCEL_SUPPORT_LARGE_FUNCTIONS === "1"
      ? {
          "/api/digest/\\[projectId\\]": [
            "./node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/**/*",
          ],
        }
      : {},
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

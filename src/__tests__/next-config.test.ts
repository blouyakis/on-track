import { afterEach, describe, expect, test, vi } from "vitest";

// next.config.ts reads the environment when it is loaded, so each test
// loads a fresh copy after setting the variable.
async function loadConfig() {
  vi.resetModules();
  return (await import("../../next.config")).default;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

// The Agent SDK's linux-x64 binary (about 414 MB) is over a Vercel
// function's standard limit. It is traced into the digest route only when
// Large functions are switched on, so without them the build cannot fail on
// size and the digest says it is not available instead (#48).
describe("next.config.ts: the digest binary", () => {
  test("with VERCEL_SUPPORT_LARGE_FUNCTIONS=1, the digest route alone gets the binary", async () => {
    vi.stubEnv("VERCEL_SUPPORT_LARGE_FUNCTIONS", "1");

    const config = await loadConfig();

    expect(config.outputFileTracingIncludes).toEqual({
      "/api/digest/\\[projectId\\]": [
        "./node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/**/*",
      ],
    });
  });

  test.each([
    ["unset", undefined],
    ["empty", ""],
    ["0", "0"],
    ["true", "true"],
  ])("with the variable %s, no binary is traced", async (_name, value) => {
    vi.stubEnv("VERCEL_SUPPORT_LARGE_FUNCTIONS", value);

    const config = await loadConfig();

    expect(config.outputFileTracingIncludes ?? {}).toEqual({});
  });

  test("the SDK stays unbundled either way, so it can look for the binary", async () => {
    const config = await loadConfig();

    expect(config.serverExternalPackages).toContain(
      "@anthropic-ai/claude-agent-sdk",
    );
  });
});

// #43: no page may be shown inside another site's frame. Otherwise a site
// could lay /auth/reset under a fake button and get a visitor to press
// "Continue" for the attacker's own reset link (security review of #144).
describe("next.config.ts: frame headers", () => {
  test("every path refuses to be framed", async () => {
    const config = await loadConfig();

    const rules = (await config.headers?.()) ?? [];
    const all = rules.find((rule) => rule.source === "/:path*");

    expect(all?.headers).toEqual(
      expect.arrayContaining([
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      ]),
    );
  });
});

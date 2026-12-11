import { existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  DIGEST_MODEL,
  DIGEST_TIMEOUT_MS,
  digestAgentAvailable,
  runDigestAgent,
} from "@/app/digest-agent";

// The Agent SDK is mocked at its boundary: no request leaves the test.
vi.mock("@anthropic-ai/claude-agent-sdk", () => ({ query: vi.fn() }));

const queryMock = vi.mocked(query);

type Options = NonNullable<Parameters<typeof query>[0]["options"]>;

// A fake run that yields the given messages, like query()'s async generator.
function fakeRun(messages: unknown[]) {
  return (async function* () {
    for (const message of messages) yield message;
  })() as unknown as ReturnType<typeof query>;
}

function success(text: string) {
  return { type: "result", subtype: "success", is_error: false, result: text };
}

const request = {
  systemPrompt: "SYSTEM",
  userMessage: "USER",
  apiKey: "test-key-not-real",
};

function lastOptions(): Options {
  const call = queryMock.mock.calls.at(-1);
  if (!call?.[0].options) throw new Error("query() was not called");
  return call[0].options;
}

beforeEach(() => {
  queryMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("runDigestAgent", () => {
  test("returns the model's text on success", async () => {
    queryMock.mockReturnValue(fakeRun([success("The digest.")]));

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: true,
      text: "The digest.",
    });
  });

  test("sends the user message as the prompt and the fixed system prompt", async () => {
    queryMock.mockReturnValue(fakeRun([success("ok")]));

    await runDigestAgent(request);

    expect(queryMock.mock.calls[0][0].prompt).toBe("USER");
    expect(lastOptions().systemPrompt).toBe("SYSTEM");
  });

  test(`uses ${DIGEST_MODEL}`, async () => {
    queryMock.mockReturnValue(fakeRun([success("ok")]));

    await runDigestAgent(request);

    expect(DIGEST_MODEL).toBe("claude-haiku-5-5");
    expect(lastOptions().model).toBe("claude-haiku-5-5");
  });

  // PRD: the agent uses no tools and does not open links.
  test("gives the agent no tools, no MCP servers, no settings and one turn", async () => {
    queryMock.mockReturnValue(fakeRun([success("ok")]));

    await runDigestAgent(request);

    const options = lastOptions();
    expect(options.tools).toEqual([]);
    expect(options.allowedTools).toEqual([]);
    expect(options.mcpServers).toEqual({});
    expect(options.strictMcpConfig).toBe(true);
    expect(options.settingSources).toEqual([]);
    expect(options.maxTurns).toBe(1);
    expect(options.persistSession).toBe(false);
  });

  // The subprocess gets the key and nothing else from the server's
  // environment, so no other secret can reach it.
  test("passes the API key and not the rest of the server's environment", async () => {
    vi.stubEnv("SUPABASE_SECRET_FOR_TEST", "must-not-leak");
    queryMock.mockReturnValue(fakeRun([success("ok")]));

    await runDigestAgent(request);

    const env = lastOptions().env ?? {};
    expect(env.ANTHROPIC_API_KEY).toBe("test-key-not-real");
    expect(Object.values(env)).not.toContain("must-not-leak");
    vi.unstubAllEnvs();
  });

  test("reports an error when the run ends without success", async () => {
    queryMock.mockReturnValue(
      fakeRun([
        {
          type: "result",
          subtype: "error_during_execution",
          is_error: true,
          errors: ["boom"],
        },
      ]),
    );

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: false,
      reason: "error",
    });
  });

  test("reports an error when a successful result is flagged as an error", async () => {
    queryMock.mockReturnValue(
      fakeRun([{ ...success("API Error: 401"), is_error: true }]),
    );

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: false,
      reason: "error",
    });
  });

  test("reports an error when the run ends with no result", async () => {
    queryMock.mockReturnValue(fakeRun([]));

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: false,
      reason: "error",
    });
  });

  test("reports an error when the SDK throws, and does not rethrow", async () => {
    queryMock.mockImplementation(() => {
      throw new Error("spawn failed");
    });

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: false,
      reason: "error",
    });
  });

  test("reports an empty answer as an error", async () => {
    queryMock.mockReturnValue(fakeRun([success("   ")]));

    await expect(runDigestAgent(request)).resolves.toEqual({
      ok: false,
      reason: "error",
    });
  });

  test(`aborts the run and reports a timeout after ${DIGEST_TIMEOUT_MS} ms`, async () => {
    vi.useFakeTimers();
    queryMock.mockImplementation(({ options }) => {
      const signal = options?.abortController?.signal;
      return (async function* () {
        await new Promise((_, reject) => {
          signal?.addEventListener("abort", () => reject(new Error("aborted")));
        });
      })() as unknown as ReturnType<typeof query>;
    });

    const run = runDigestAgent(request);
    await vi.advanceTimersByTimeAsync(DIGEST_TIMEOUT_MS);

    await expect(run).resolves.toEqual({ ok: false, reason: "timeout" });
    expect(lastOptions().abortController?.signal.aborted).toBe(true);
  });

  // PRD: prompts and digests are not written to logs.
  test("never logs the prompt or the digest", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    queryMock.mockReturnValue(
      fakeRun([
        {
          type: "result",
          subtype: "error_during_execution",
          is_error: true,
          errors: ["USER"],
        },
      ]),
    );

    await runDigestAgent(request);

    const logged = JSON.stringify([
      ...vi.mocked(console.error).mock.calls,
      ...log.mock.calls,
    ]);
    expect(logged).not.toContain("USER");
    expect(logged).not.toContain("SYSTEM");
  });
});

// The Agent SDK runs Claude Code as a native binary from a per-platform
// package. Where that binary is missing (for example a host that leaves it
// out of the deployed function), the digest is unavailable and the request
// is refused before a run is counted.
describe("digestAgentAvailable", () => {
  test("is true when the binary for this platform resolves", () => {
    const resolve = vi.fn((id: string) => `/modules/${id}`);

    expect(digestAgentAvailable(resolve, "darwin", "arm64")).toBe(true);
    expect(resolve).toHaveBeenCalledWith(
      "@anthropic-ai/claude-agent-sdk-darwin-arm64/claude",
    );
  });

  test("is false when no binary resolves", () => {
    const resolve = vi.fn(() => {
      throw new Error("Cannot find module");
    });

    expect(digestAgentAvailable(resolve, "linux", "x64")).toBe(false);
  });

  test("on Linux, accepts the glibc or the musl build", () => {
    const resolve = vi.fn((id: string) => {
      if (!id.includes("-musl/")) throw new Error("Cannot find module");
      return `/modules/${id}`;
    });

    expect(digestAgentAvailable(resolve, "linux", "x64")).toBe(true);
    expect(resolve).toHaveBeenCalledWith(
      "@anthropic-ai/claude-agent-sdk-linux-x64-musl/claude",
    );
  });

  test("on Windows, looks for claude.exe", () => {
    const resolve = vi.fn((id: string) => `/modules/${id}`);

    digestAgentAvailable(resolve, "win32", "x64");

    expect(resolve).toHaveBeenCalledWith(
      "@anthropic-ai/claude-agent-sdk-win32-x64/claude.exe",
    );
  });
});

// Security review on #132: the subprocess gets its own private folder for
// each run, not the shared temp folder, and the folder is removed after.
describe("runDigestAgent: the agent's folder", () => {
  test("is a new private folder under the temp folder, used as cwd, HOME and TMPDIR", async () => {
    let seen: { cwd?: string; home?: string; mode?: number } = {};
    queryMock.mockImplementation(({ options }) => {
      const cwd = options?.cwd;
      seen = {
        cwd,
        home: options?.env?.HOME,
        mode: cwd ? statSync(cwd).mode & 0o777 : undefined,
      };
      expect(options?.env?.TMPDIR).toBe(cwd);
      return fakeRun([success("ok")]);
    });

    await runDigestAgent(request);

    expect(seen.cwd).not.toBe(tmpdir());
    expect(seen.cwd?.startsWith(join(tmpdir(), "ontrack-digest-"))).toBe(true);
    expect(seen.home).toBe(seen.cwd);
    expect(seen.mode).toBe(0o700);
  });

  test("is different for each run and removed afterwards, also on failure", async () => {
    const folders: string[] = [];
    queryMock.mockImplementation(({ options }) => {
      if (options?.cwd) folders.push(options.cwd);
      return fakeRun([]);
    });

    await runDigestAgent(request);
    queryMock.mockImplementationOnce(({ options }) => {
      if (options?.cwd) folders.push(options.cwd);
      throw new Error("spawn failed");
    });
    await runDigestAgent(request);

    expect(folders).toHaveLength(2);
    expect(folders[0]).not.toBe(folders[1]);
    expect(folders.some((folder) => existsSync(folder))).toBe(false);
  });
});

// Security review on #132, finding 3: the module that reads the API key is
// marked server-only, so importing it from a client module fails the build.
describe("digest-agent.ts", () => {
  test('imports "server-only" before anything else', async () => {
    const { readFile } = await import("node:fs/promises");
    const source = await readFile(
      join(process.cwd(), "src/app/digest-agent.ts"),
      "utf8",
    );

    const firstImport = source
      .split("\n")
      .find((line) => line.startsWith("import "));
    expect(firstImport).toBe('import "server-only";');
  });
});

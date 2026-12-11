import "server-only";
import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";

// The one place OnTrack calls an AI model (#48). It runs only on the server:
// it is imported by the digest route's service (digest-service.ts) and
// nothing in the browser.
// Tests mock this module at its boundary.
//
// The agent is given as little as possible: no tools (built-in or MCP), no
// filesystem settings or CLAUDE.md, one turn, no saved session, and an
// environment with the API key and nothing else of the server's. It cannot
// open links, run commands or read files, so the most a prompt injection in
// an entry can do is change the wording of the digest.

export const DIGEST_MODEL = "claude-haiku-5-5";
export const DIGEST_TIMEOUT_MS = 30_000;

export type DigestAgentResult =
  { ok: true; text: string } | { ok: false; reason: "timeout" | "error" };

export type DigestAgentRequest = {
  systemPrompt: string;
  userMessage: string;
  apiKey: string;
  timeoutMs?: number;
};

const BINARY_PACKAGE = "@anthropic-ai/claude-agent-sdk";

// Resolved at run time from the app's node_modules. The module is fetched
// with process.getBuiltinModule so the bundler leaves the lookup alone;
// a bundled require.resolve of a computed name always fails.
function defaultResolve(id: string): string {
  const { createRequire } = process.getBuiltinModule("node:module");
  return createRequire(`${process.cwd()}/`).resolve(id);
}

/**
 * Whether the Agent SDK can start here. The SDK runs Claude Code as a native
 * binary from a per-platform package, looked up the same way the SDK does.
 * Where it is missing, for example in a deployed function that leaves it
 * out, the digest is refused before a run is counted, because no request
 * could be sent.
 */
export function digestAgentAvailable(
  resolve: (id: string) => string = defaultResolve,
  platform: string = process.platform,
  arch: string = process.arch,
): boolean {
  const variants =
    platform === "linux"
      ? [`linux-${arch}`, `linux-${arch}-musl`]
      : [`${platform}-${arch}`];
  const binary = platform === "win32" ? "claude.exe" : "claude";
  return variants.some((variant) => {
    try {
      resolve(`${BINARY_PACKAGE}-${variant}/${binary}`);
      return true;
    } catch {
      return false;
    }
  });
}

// Only fixed messages go to the server log, never the prompt, the entries,
// the digest or what the SDK reports back (which can quote them).
function logFailure(reason: "timeout" | "error"): void {
  console.error(
    reason === "timeout"
      ? "The project digest timed out."
      : "The project digest failed.",
  );
}

export async function runDigestAgent({
  systemPrompt,
  userMessage,
  apiKey,
  timeoutMs = DIGEST_TIMEOUT_MS,
}: DigestAgentRequest): Promise<DigestAgentResult> {
  const abortController = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A private folder for this run only (mode 0700), used as the working
  // folder, HOME and TMPDIR, and removed afterwards. Whatever Claude Code
  // writes there is never shared with another run or another user. It is
  // made synchronously so the timeout covers only the model call.
  let scratch: string | null = null;

  try {
    scratch = mkdtempSync(join(tmpdir(), "ontrack-digest-"));
    timer = setTimeout(() => abortController.abort(), timeoutMs);
    const run = query({
      prompt: userMessage,
      options: {
        model: DIGEST_MODEL,
        systemPrompt,
        tools: [],
        allowedTools: [],
        mcpServers: {},
        strictMcpConfig: true,
        settingSources: [],
        maxTurns: 1,
        persistSession: false,
        effort: "low",
        cwd: scratch,
        abortController,
        // Replaces the subprocess environment entirely: the key, and the
        // few variables the process needs to start, but none of the
        // server's other variables (database keys and the like).
        env: {
          ANTHROPIC_API_KEY: apiKey,
          PATH: process.env.PATH,
          HOME: scratch,
          TMPDIR: scratch,
          CLAUDE_AGENT_SDK_CLIENT_APP: "on-track-digest",
          DISABLE_TELEMETRY: "1",
          CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
        },
      },
    });

    for await (const message of run) {
      if (message.type !== "result") continue;
      if (
        message.subtype === "success" &&
        !message.is_error &&
        message.result.trim() !== ""
      ) {
        return { ok: true, text: message.result.trim() };
      }
      break;
    }
    if (abortController.signal.aborted) {
      logFailure("timeout");
      return { ok: false, reason: "timeout" };
    }
    logFailure("error");
    return { ok: false, reason: "error" };
  } catch {
    const reason = abortController.signal.aborted ? "timeout" : "error";
    logFailure(reason);
    return { ok: false, reason };
  } finally {
    clearTimeout(timer);
    if (scratch !== null) {
      await rm(scratch, { recursive: true, force: true }).catch(() => {
        console.error("Removing the digest's temporary folder failed.");
      });
    }
  }
}

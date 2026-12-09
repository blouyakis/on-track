import { tmpdir } from "node:os";
import { query } from "@anthropic-ai/claude-agent-sdk";

// The one place OnTrack calls an AI model (#48). It runs only on the server:
// it is imported by the digest server action and nothing in the browser.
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
  const timer = setTimeout(() => abortController.abort(), timeoutMs);
  const scratch = tmpdir();

  try {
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
  }
}

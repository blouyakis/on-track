# Homework 5: Barbara

HW5 is an individual submission. This folder holds my evidence; Ziye's is separate. The skill is mine (`/add-feature`), and the MCP server is a different one from Ziye's Playwright server, as the professor asked.

## Part 2: MCP server integration (issue #92)

| Evidence | What it shows |
| --- | --- |
| [`/.mcp.json`](../../../.mcp.json) | The `vercel` entry, added with `claude mcp add --scope project --transport http vercel https://mcp.vercel.com`. |
| [`vercel-mcp-setup.md`](vercel-mcp-setup.md) | How to reproduce the setup, what the server enables, and the security notes. |
| [`src/__tests__/mcp-config.test.ts`](../../../src/__tests__/mcp-config.test.ts) | The test that pins the entry to the official URL and keeps secrets out of `.mcp.json`. |
| [`vercel-mcp-demo-session.txt`](vercel-mcp-demo-session.txt) | The demo session (Dec 3, 2026), exported with `/export`: production was built from `f5e0b0a`, the same commit as `origin/main`; the preview for PR #93 built from its head commit `b1c9ef7`; no runtime errors in 24 hours. |
| [`vercel-mcp-demo-calls.md`](vercel-mcp-demo-calls.md) | Every tool call of that session with its input and result, taken from the raw transcript because the export collapses them. Eight read-only calls to the server; two log reads refused by the Hobby plan's one-hour retention. |

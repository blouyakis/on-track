# Homework 5: Barbara

HW5 is an individual submission. This folder holds my evidence; Ziye's is separate. The skill is mine (`/add-feature`), and the MCP server is a different one from Ziye's Playwright server, as the professor asked.

## Part 2: MCP server integration (issue #92)

| Evidence | What it shows |
| --- | --- |
| [`/.mcp.json`](../../../.mcp.json) | The `vercel` entry, added with `claude mcp add --scope project --transport http vercel https://mcp.vercel.com`. |
| [`vercel-mcp-setup.md`](vercel-mcp-setup.md) | How to reproduce the setup, what the server enables, and the security notes. |
| [`src/__tests__/mcp-config.test.ts`](../../../src/__tests__/mcp-config.test.ts) | The test that pins the entry to the official URL and keeps secrets out of `.mcp.json`. |

The session log of the task done through the server is added once the task has run.

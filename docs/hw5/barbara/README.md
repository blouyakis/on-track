# Homework 5: Barbara Louyakis

OnTrack (CS6983 Project 3) · Barbara Louyakis · Issue #99

HW5 is an individual assignment. My parts are the `/add-feature` skill and the Vercel MCP server. `/log` and the Playwright MCP server are Ziye's ([`docs/hw5/ziye/`](../ziye/)) and are not part of this submission.

## The four deliverables

| Deliverable | Where it is |
| --- | --- |
| 1. The repository, with `.claude/skills/` and the custom skill in v1 and v2 | [`.claude/skills/add-feature/versions/v1.md`](../../../.claude/skills/add-feature/versions/v1.md) (v1) and [`.claude/skills/add-feature/SKILL.md`](../../../.claude/skills/add-feature/SKILL.md) (v2), both with `name` and `description` metadata. What changed and why: [`docs/skills/add-feature/README.md`](../../skills/add-feature/README.md). |
| 2. MCP server configuration and usage demonstration | [`.mcp.json`](../../../.mcp.json), the setup guide [`vercel-mcp-setup.md`](vercel-mcp-setup.md), and the demo under [Part 2](#part-2-mcp-server-integration-issue-92) |
| 3. Screenshots or session logs showing the skill and MCP in action | The `/add-feature` session logs under [Part 1](#part-1-the-add-feature-skill), and the MCP session log and call record under [Part 2](#part-2-mcp-server-integration-issue-92) |
| 4. Retrospective document, 1 to 2 pages | [`retrospective.md`](retrospective.md) |

## Part 1: the `/add-feature` skill

`/add-feature <issue>` takes one GitHub issue to a pull request, test first: it reads the issue, writes a plan, waits for approval, commits a failing test before each piece of code, waits again before the push, and opens the PR with the AI disclosure. v1 is PR #60 (issue #15); v2 is PR #70 (issue #16).

| Evidence | What it shows |
| --- | --- |
| [`.claude/skills/add-feature/versions/v1.md`](../../../.claude/skills/add-feature/versions/v1.md) | v1, as merged in PR #60. |
| [`.claude/skills/add-feature/SKILL.md`](../../../.claude/skills/add-feature/SKILL.md) | v2, the version Claude Code loads. |
| [`docs/skills/add-feature/README.md`](../../skills/add-feature/README.md) | The write-up: what the two v1 runs showed, what v2 changes because of each finding, and the first v2 run. |
| [`v1-writing-session.txt`](../../skills/add-feature/v1-writing-session.txt) | The session that wrote v1. |
| [`first-run-session.txt`](../../skills/add-feature/first-run-session.txt) | v1 on issue #20, authentication (PR #61): 28 commits, 315 tests. |
| [`second-run-session.txt`](../../skills/add-feature/second-run-session.txt) | v1 on issue #21, projects and invite codes (PR #66): 24 commits, 394 tests plus 32 database tests. |
| [`v2-writing-session.txt`](../../skills/add-feature/v2-writing-session.txt) | The session that wrote v2 from those two runs. |
| [`v2-first-run-session.txt`](../../skills/add-feature/v2-first-run-session.txt) | v2 on issue #22, project log visibility and filters (PR #79): 14 commits, 512 tests plus 40 database tests. |

## Part 2: MCP server integration (issue #92)

| Evidence | What it shows |
| --- | --- |
| [`/.mcp.json`](../../../.mcp.json) | The `vercel` entry, added with `claude mcp add --scope project --transport http vercel https://mcp.vercel.com`. |
| [`vercel-mcp-setup.md`](vercel-mcp-setup.md) | How to reproduce the setup, what the server enables, and the security notes. |
| [`src/__tests__/mcp-config.test.ts`](../../../src/__tests__/mcp-config.test.ts) | The test that pins the entry to the official URL and keeps secrets out of `.mcp.json`. |
| [`vercel-mcp-demo-session.txt`](vercel-mcp-demo-session.txt) | The demo session (Dec 3, 2026), exported with `/export`: production was built from `f5e0b0a`, the same commit as `origin/main`; the preview for PR #93 built from its head commit `b1c9ef7`; no runtime errors in 24 hours. |
| [`vercel-mcp-demo-calls.md`](vercel-mcp-demo-calls.md) | Every tool call of that session with its input and result, taken from the raw transcript because the export collapses them. Eight read-only calls to the server; two log reads refused by the Hobby plan's one-hour retention. |
| [`vercel-mcp-logs-session.txt`](vercel-mcp-logs-session.txt) | A second session the same morning, run because the first could not show a log line: six requests were sent to production, then one prompt read the last 30 minutes of production's runtime logs. |
| [`vercel-mcp-logs-calls.md`](vercel-mcp-logs-calls.md) | Every tool call of that session with its input and result. Three read-only calls to the server; six log lines read, none at error, fatal or warning level, and no status codes, which runtime logs do not carry. |

## Part 3: retrospective

- [`retrospective.md`](retrospective.md): my retrospective, answering the three questions. How did the custom skill change my workflow? What did MCP enable that was not possible before? What would I build next?

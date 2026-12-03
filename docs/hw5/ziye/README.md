# Homework 5: Ziye Huang

OnTrack (CS6983 Project 3) · Ziye Huang · Issue #90

HW5 is an individual assignment. My parts are the `/log` skill and the Playwright MCP server. `/add-feature` and the Vercel MCP are Barbara's and are not part of this submission. The shared team index is [`docs/hw5/README.md`](../README.md).

## The four deliverables

| Deliverable | Where it is |
| --- | --- |
| 1. The repository, with `.claude/skills/` and the custom skill in v1 and v2 | [`.claude/skills/log/versions/v1.md`](../../../.claude/skills/log/versions/v1.md) (v1) and [`.claude/skills/log/SKILL.md`](../../../.claude/skills/log/SKILL.md) (v2), both with `name` and `description` metadata. What changed and why: [`log-skill-v1-to-v2.md`](log-skill-v1-to-v2.md). |
| 2. MCP server configuration and usage demonstration | [`.mcp.json`](../../../.mcp.json), the setup guide [`playwright-mcp-setup.md`](../playwright-mcp-setup.md), and the demo described under [Part 2](#part-2-the-playwright-mcp-server) below |
| 3. Screenshots or session logs showing the skill and MCP in action | The `/log` session logs under [Part 1](#part-1-the-log-skill), and the MCP session log and screenshots under [Part 2](#part-2-the-playwright-mcp-server) |
| 4. Retrospective document, 1 to 2 pages | [`retrospective.md`](retrospective.md) |

## Part 1: the `/log` skill

`/log` turns a pasted Slack thread into entries in `docs/communication-log.md` and, for a standup, a file in `docs/sprints/sprint-N/standups/`. v1 (PR #54) could only append. v2 (PR #75, issue #71) can also correct an existing entry.

| Evidence | What it shows |
| --- | --- |
| [`.claude/skills/log/versions/v1.md`](../../../.claude/skills/log/versions/v1.md) | v1, kept byte for byte from commit `d0ccf81`, the result of four iterations inside PR #54. |
| [`.claude/skills/log/SKILL.md`](../../../.claude/skills/log/SKILL.md) | v2, the version Claude Code loads, with correction mode (`/log fix N`). |
| [`log-skill-v1-to-v2.md`](log-skill-v1-to-v2.md) | My write-up: how the versions are numbered, why v2 was needed (entry 23), what changed, and the real runs. |
| [`docs/skills/log/README.md`](../../skills/log/README.md) | The longer team write-up of v1 to v2. |
| [`first-run-session.txt`](../../skills/log/first-run-session.txt) | v1 run 1 on the real Nov 21 thread: produced entry 13, and led to commit `ae06937`. |
| [`second-run-session.txt`](../../skills/log/second-run-session.txt) | v1 run 2 on the same thread: saw entry 13 already covered it and added nothing; led to `2b43a0c`. |
| [`third-run-session.txt`](../../skills/log/third-run-session.txt) | v1 run 3 on the same thread: a test of the standup questions; led to `d0ccf81`. |
| [`entries-24-26-session.txt`](../../skills/log/entries-24-26-session.txt) | Barbara's v1 run (PR #65), where entry 23 could not be corrected by v1. This is the run that led to v2; credit to Barbara. |
| [`correction-run-session.txt`](../../skills/log/correction-run-session.txt) | My first v2 run (PR #75): `/log fix 27, 28`, each change shown as a diff before writing. |
| [`fix-27-session.txt`](../../skills/log/fix-27-session.txt) | My second v2 run (PR #76): `/log fix 27`, the first run to remove a standup file. |

## Part 2: the Playwright MCP server

I connected the [Playwright MCP server](https://github.com/microsoft/playwright-mcp) to Claude Code at project scope (issue #17, PR #68) and used it to drive the running app: sign in as the seeded contributor, add a Meeting entry, confirm it in the project log, and check the future-date rule. The run found that a future-dated entry (2026-12-31) was accepted; PR #73 (part of #32) now rejects it.

| Evidence | What it shows |
| --- | --- |
| [`.mcp.json`](../../../.mcp.json) | The shared config, created with `claude mcp add --scope project`. The version is pinned, `--isolated` keeps the browser profile in memory, and there are no secrets. |
| [`src/__tests__/mcp-config.test.ts`](../../../src/__tests__/mcp-config.test.ts) | Fails `npm test` if the version is unpinned, `--isolated` is dropped, or a secret is added. |
| [`playwright-mcp-setup.md`](../playwright-mcp-setup.md) | Setup someone else can follow, and what the server enables. |
| [`playwright-mcp-session.txt`](../playwright-mcp-session.txt) | The demo session: every `mcp__playwright__*` call with its input and result. |
| [`screenshots/01-future-date-accepted.png`](../screenshots/01-future-date-accepted.png) | The page right after the 2026-12-31 entry was accepted. |
| [`screenshots/02-project-log-with-new-entry.png`](../screenshots/02-project-log-with-new-entry.png) | The project log with the new Meeting entry. |

## Part 3: retrospective

- [`retrospective.md`](retrospective.md): my retrospective, answering the three questions. How did the custom skill change my workflow? What did MCP enable that was not possible before? What would I build next?

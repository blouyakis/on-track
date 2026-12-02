# Homework 5

OnTrack (CS6983 Project 3) · Barbara (Bobbi) Louyakis, Ziye Huang

This page lists each piece of HW5 evidence and what it shows.

- [The four deliverables](#the-four-deliverables)
- [Part 1: Custom skill (issue #16)](#part-1-custom-skill-issue-16)
- [Part 2: MCP server integration (issue #17)](#part-2-mcp-server-integration-issue-17)
- [Part 3: Retrospective (issue #18)](#part-3-retrospective-issue-18)

## The four deliverables

| Deliverable | Where it is |
| --- | --- |
| 1. The repository, with `.claude/skills/` and the custom skill in v1 and v2 | [`.claude/skills/add-feature/`](../../.claude/skills/add-feature/) and [`.claude/skills/log/`](../../.claude/skills/log/). In each, `SKILL.md` is v2 and `versions/v1.md` is v1. |
| 2. MCP server configuration and usage demonstration | [`.mcp.json`](../../.mcp.json), and [Part 2](#part-2-mcp-server-integration-issue-17) below |
| 3. Screenshots or session logs showing the skill and MCP in action | The session logs listed under [Part 1](#part-1-custom-skill-issue-16), and the session log and screenshots under [Part 2](#part-2-mcp-server-integration-issue-17) |
| 4. Retrospective document, 1 to 2 pages | [`retrospective.md`](retrospective.md) |

## Part 1: Custom skill (issue #16)

Our custom skill is `/add-feature`, which takes one GitHub issue to a pull request, test first. We wrote v1, ran it on two real issues, wrote v2 from what those runs and the reviews showed, and ran v2 on a third issue. A second skill, `/log`, went from v1 to v2 the same way.

### `/add-feature`

| Evidence | What it shows |
| --- | --- |
| [`.claude/skills/add-feature/SKILL.md`](../../.claude/skills/add-feature/SKILL.md) | v2, the version Claude Code loads: the metadata, the hard rules, the seven steps and the two approval gates. |
| [`.claude/skills/add-feature/versions/v1.md`](../../.claude/skills/add-feature/versions/v1.md) | v1, kept byte for byte as it was merged in PR #60. |
| [`docs/skills/add-feature/README.md`](../skills/add-feature/README.md) | The v1 to v2 write-up: what went wrong or was unclear in v1, the source of each finding, and what v2 does about it. It also covers the first run of v2. |
| [`v1-writing-session.txt`](../skills/add-feature/v1-writing-session.txt) | The session in which v1 was written. |
| [`first-run-session.txt`](../skills/add-feature/first-run-session.txt) | v1 on a real task: issue #20, authentication. It ended in PR #61 with 28 commits and 315 passing tests. |
| [`second-run-session.txt`](../skills/add-feature/second-run-session.txt) | v1 on a second real task: issue #21, projects and invite codes. It ended in PR #66 with 24 commits, 394 passing tests and 32 database tests. |
| [`v2-writing-session.txt`](../skills/add-feature/v2-writing-session.txt) | The session in which v2 was written from the findings of both runs and both reviews (PR #70). |
| [`v2-first-run-session.txt`](../skills/add-feature/v2-first-run-session.txt) | v2 on a real task: issue #22, project log filters. It ended in PR #79 with 14 commits, 512 passing tests and 40 database tests, and shows the v2 changes in use. |

### `/log`, the second skill

| Evidence | What it shows |
| --- | --- |
| [`.claude/skills/log/SKILL.md`](../../.claude/skills/log/SKILL.md) | v2: it turns a pasted Slack thread into communication log entries and standup files, and can correct an existing entry. |
| [`.claude/skills/log/versions/v1.md`](../../.claude/skills/log/versions/v1.md) | v1, which could only append. |
| [`docs/skills/log/README.md`](../skills/log/README.md) | The v1 to v2 write-up: why v2 was needed (entry 23), what changed, and what two v2 runs showed. |
| [`first-run-session.txt`](../skills/log/first-run-session.txt), [`second-run-session.txt`](../skills/log/second-run-session.txt), [`third-run-session.txt`](../skills/log/third-run-session.txt) | Ziye's three runs of v1 on the same Nov 21 thread, from the PR that added the skill (#54). |
| [`entries-18-20-session.txt`](../skills/log/entries-18-20-session.txt) | Barbara's run of v1 on Nov 24: entries 18 to 20 and two standup files (PR #62). |
| [`entries-24-26-session.txt`](../skills/log/entries-24-26-session.txt) | Barbara's run of v1 on Nov 29: entries 24 to 26, and the fix to entry 23 that v1 could not make, which led to v2 (PR #65). |
| [`correction-run-session.txt`](../skills/log/correction-run-session.txt) | Ziye's first run of v2, on Nov 29: two entries corrected, each change shown as a diff before it was written (PR #75). |
| [`entries-30-33-session.txt`](../skills/log/entries-30-33-session.txt) | Barbara's run of v2 on Nov 30: entries 30 to 33. It caught a clash with entry numbers in an open PR before writing (PR #80). |

## Part 2: MCP server integration (issue #17)

We connected the [Playwright MCP server](https://github.com/microsoft/playwright-mcp)
to Claude Code at project scope, then used it to drive the running app.

### Configuration

- [`/.mcp.json`](../../.mcp.json): the shared server config, created with
  `claude mcp add --scope project playwright -- npx -y @playwright/mcp@0.0.86 --isolated`.
  It holds no secrets: no env values, headers or keys.
- [`/src/__tests__/mcp-config.test.ts`](../../src/__tests__/mcp-config.test.ts):
  fails `npm test` if any `npx` server's version is unpinned, `--isolated` is
  dropped, or a value in a common secret format (including a password in a
  connection string) is added. Written first and seen failing (ENOENT), then
  made to pass by adding `.mcp.json`.
- [`playwright-mcp-setup.md`](playwright-mcp-setup.md): setup someone else can
  follow, and what the server enables.

### The task done through MCP

Goal: as the seeded contributor, add a Meeting entry through the entry form
and confirm it shows up in the project log. Also check that a future-dated
entry is rejected. Every browser action went through `mcp__playwright__*`
tools against `next dev` on port 3017 with the local Supabase stack.

Steps (all in [`playwright-mcp-session.txt`](playwright-mcp-session.txt)):

1. `browser_navigate` to `/`. The app redirected to `/sign-in`.
2. `browser_snapshot` to read the form, then `browser_fill_form` and
   `browser_click` to sign in as `demo.contributor@ontrack.local`.
3. `browser_click` on "Demo Project" and `browser_snapshot` of the project
   page: the entry form and the three seeded entries.
4. `browser_select_option` "Meeting". The snapshot showed the Attendees,
   Decisions made and Action items fields appear.
5. Future-date check: filled the form with **2026-12-31** and submitted. The
   app answered "Entry added.", so the entry was **accepted**
   ([`screenshots/01-future-date-accepted.png`](screenshots/01-future-date-accepted.png)).
6. Valid entry: Meeting on 2026-11-25, 1.5 h, with details, a link to issue
   #17, attendees, decisions and action items. Submitted: "Entry added."
7. `browser_snapshot` of the project log: the new entry is listed with every
   field, in date order, newest first (below the Dec 31 entry)
   ([`screenshots/02-project-log-with-new-entry.png`](screenshots/02-project-log-with-new-entry.png)).
8. `browser_console_messages`: no errors after the env file was in place.
   `browser_close`.

### What it found

The PRD rule "Date is required and cannot be in the future" is not enforced
yet: the server saved an entry dated 2026-12-31. This is expected for now:
`src/lib/entry-required-fields.ts` checks only that fields are present, and the
remaining validation rules are open issue
[#32](https://github.com/blouyakis/on-track/issues/32). It is out of scope for
#17, so nothing was changed. When #32 lands, the same MCP run should show the
error message instead.

Two entries from this run (2026-12-31 and 2026-11-25) stay in the local
database until the next `npx supabase db reset`.

### Files

- [`playwright-mcp-session.txt`](playwright-mcp-session.txt): the session log.
- [`screenshots/01-future-date-accepted.png`](screenshots/01-future-date-accepted.png):
  the page right after the future-dated entry was accepted.
- [`screenshots/02-project-log-with-new-entry.png`](screenshots/02-project-log-with-new-entry.png):
  the project log after the valid entry.

## Part 3: Retrospective (issue #18)

- [`retrospective.md`](retrospective.md): our retrospective, answering the three questions the assignment asks. How did the custom skill change our workflow, and what became easier? What did the MCP integration enable that was not possible before? What would we build next?

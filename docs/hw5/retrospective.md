# HW5 Retrospective: Custom Skill + MCP Integration

Nov 30, 2026

CS6983 AI Coding, Fall 2026 · OnTrack (Project 3) · Barbara Louyakis, Ziye Huang

## 1. How did the custom skill change our workflow?

The skill turned a routine we had to re-explain in every session into one command with fixed stopping points. `/add-feature <issue>` takes one GitHub issue to a pull request, test first. It reads the issue, writes a plan, waits for approval, commits a failing test before each piece of code, waits again before the push, and opens the PR with our AI disclosure.

Before the skill, each of those steps lived in a prompt we typed from memory, and the steps we forgot were the ones that slipped. With the skill, three tasks became easier:

- **Starting an issue.** The plan now arrives in the same shape every time. In v2 it also lists the decisions the issue leaves open, each with a default. On issue #22 that was six decisions and one question, and Barbara answered all of them in one message before any test was written.
- **Keeping TDD honest.** The red commit comes before the green one without anyone asking for it. After each commit the skill says in one sentence which checks ran, so the history and the session log agree.
- **Reviewing a partner's PR.** Every PR from the skill has the same description, the same disclosure and a commit list that follows the plan. The reviewer checks commits against the plan and does not have to read one large diff.

We tested v1 on two real tasks, and both ended in a PR that Ziye reviewed and approved.

| Run | Issue | PR | Result |
| --- | --- | --- | --- |
| v1, run 1 | #20, authentication | #61 | 28 commits, 315 tests passing |
| v1, run 2 | #21, projects and invite codes | #66 | 24 commits, 394 tests passing, 32 database tests |
| v2, run 1 | #22, project log filters | #79 | 14 commits, 512 tests passing, 40 database tests |

The more useful lesson was what v1 left out. It did what it said, and the problems were all in places where it said nothing. In run 1 another session switched the branch in the middle of the work, and one commit landed on the wrong branch. In run 2 `npx supabase migration new` hung waiting for input, and the run added database tests that the skill had no step for.

v2 answers each of these with a specific rule: check the branch before every commit, run the migration command with `< /dev/null`, treat a failing database test as the red step, and report CI and the AI review after the PR opens. The first v2 run shows the last two in use. Its log collapses shell commands, so it cannot show the first two. `docs/skills/add-feature/README.md` lists every change with its source.

Our second skill, `/log`, followed the same path. It turns a pasted Slack thread into communication log entries and standup files. v1 could only append, so when entry 23 turned out to be a standup we had to fix it by hand. v2 can correct a named entry, shows every change as a diff, and writes nothing before a yes.

Writing v2 changed how we think about skills. A skill is a record of what went wrong last time, and it only improves if we save the session logs and read them.

## 2. What did MCP integration enable that was not possible before?

The Playwright MCP server let Claude Code use the running app the way a user does, which it could not do before. Until then Claude could read our code and run our tests, but it could not see a page. Any check in the browser was ours to do by hand and describe back.

For Ziye, the difference from Project 2 was large. There, every check in the browser was done by hand, and it took a lot of time. With MCP, Claude ran those checks itself. That was much more convenient, and the testing was more thorough than what we had done by hand.

We added the server at project scope with `claude mcp add --scope project`, so the configuration is in `.mcp.json` and a teammate gets it by pulling the repo. The version is pinned, the browser profile is kept in memory with `--isolated`, and a test fails `npm test` if a secret, a connection-string password or an unpinned version is added to the file.

For the demonstrated task, Claude signed in as the seeded contributor, opened Demo Project, picked the Meeting type, filled the form and confirmed the new entry in the project log. It read each page as an accessibility snapshot, so it found the Hours field and the Add entry button by role and name, with no guessing at selectors.

The run also confirmed a real gap. Claude submitted an entry dated 2026-12-31, and the app answered "Entry added." Our PRD says a date cannot be in the future. The unit tests were all green, because no rule existed yet to test, so only a check against the running app could show it. The rule was already planned as issue #32, which is now in review as PR #73.

The server complements our tests and does not replace them. A session with Claude is exploratory and costs time on every run, so repeatable browser checks went into the Playwright suite and the `e2e` job in CI. MCP is where we look for what the tests do not cover yet.

## 3. What would we build next?

Next we would close the gaps that the first v2 run showed, starting with the hosted database. OnTrack was deployed on Nov 30, and production now has its own Supabase project.

1. **A migration step, as a skill or a hook.** `/add-feature` stops at "Apply the migration to the hosted Supabase project when you are ready", and for #22 we did that by hand. A `/deploy` skill, or a check that flags a merged PR with a new migration, would make the step hard to forget.
2. **A less blunt guard hook.** Our PreToolUse hook blocks reads of secrets, writes to protected files and pushes to `main`. It also blocked a harmless script that had `.*` in a regular expression. v2 of the skill tells Claude how to rephrase, but the better fix is in the hook.
3. **More sub-agents.** We already have one, a read-only security reviewer, in PR #82. Its first run reviewed PR #79 in under three minutes for about $1.86 and raised two questions worth answering. A test-writer agent for the fast-check properties planned for Sprint 2 is the next candidate.

We have not decided whether to build the `/create-pr` skill we planned. `/add-feature` already opens the PR, so a second skill for that step may be more to keep in sync than it is worth.

**Evidence:** `.claude/skills/` (both skills, v1 and v2), `.mcp.json`, `docs/skills/` (session logs and v1 to v2 write-ups) and `docs/hw5/` (MCP setup, session log and screenshots).

# HW5 Retrospective: `/log` and the Playwright MCP server

Ziye Huang · CS6983 AI Coding, Fall 2026 · OnTrack (Project 3) · Dec 2, 2026

My parts of HW5 were the `/log` skill (v1 in PR #54, v2 in PR #75) and the Playwright MCP server (PR #68).

## 1. How did the custom skill change my workflow?

Our project keeps a communication log: every Slack exchange becomes a numbered entry with a type, topics, decisions, action items and notes, and every standup also gets its own file in `docs/sprints/sprint-N/standups/`. Barbara wrote the first twelve entries by hand. The format has many rules: the right type, decided versus proposed, a standup file for each standup, Slack showing times in the reader's time zone, and exact PR and issue numbers. Writing an entry by hand means checking each of those yourself. `/log` turns those checks into steps:

- **It asks before it guesses:** the date, the time zone and unknown speakers, in one message. It looks up every PR and issue number with `gh`.
- **It keeps decided and proposed apart.** A decision needs the other person's agreement in the thread.
- **It checks what is already logged.** In my second run it saw that entry 13 already covered the thread, and added nothing.
- **It writes the entry and the standup file together,** and shows me both before writing anything.

Writing the skill also changed how I improve one. Each of the four iterations inside PR #54 came from reading the saved session log of a real run. v2 came the same way: entry 23 in Barbara's PR #65 had to become a Standup, and v1 was append-only, so she fixed it by hand. v2 can correct a named entry, shows each change as a diff and waits for a yes. I used it on real corrections in PR #75 and PR #76.

What became easiest was trusting the log. Barbara and I both use the skill, so our entries follow the same rules, and a review of a log PR is about the content, not the formatting.

For me, `/log` made logging genuinely easy. Before, I had to decide for myself whether a message was an async update or a standup, and pull the decisions and action items out of the thread before copying them in. Now `/log` asks me those questions instead, such as "is this a standup?" or "is this Pacific time?", Claude Code usually suggests the right answer, and I just press Tab to accept it. What used to be extracting and copy-pasting is now mostly pressing Tab, and I actually like logging now.

## 2. What did MCP integration enable that was not possible before?

In Project 2, I tested everything in the browser by hand, which took a lot of time. Claude could read the code and run the unit tests, but it could not see the running app.

With the Playwright MCP server, Claude ran those checks itself, which was much more convenient and more thorough. In the demo run ([`playwright-mcp-session.txt`](../playwright-mcp-session.txt)), every browser action went through `mcp__playwright__*` tools against `next dev` and the local Supabase stack. Claude signed in as the seeded contributor, opened Demo Project, picked the Meeting type and confirmed that the meeting fields appeared, added a Meeting entry, and checked that it was listed in the project log, newest first.

The run also found a real bug. Claude submitted an entry dated 2026-12-31, and the app answered "Entry added." ([`01-future-date-accepted.png`](../screenshots/01-future-date-accepted.png)). The PRD says a date cannot be in the future. The unit tests were green because the rule did not exist yet, so only a check against the running app could show it. The rule was planned as issue #32, and PR #73 (merged Dec 2) now enforces it when an entry is created.

The server is set up at project scope in `.mcp.json`, pinned and with no secrets, so the team gets the same setup by pulling the repo.

MCP did not replace our tests. A Claude session is exploratory and costs time every run, so the checks worth repeating went into the Playwright end-to-end suite and the `e2e` job in CI. MCP is where I look for what the tests do not cover yet.

This is the part I like most. In Project 2 I checked the Playwright flows by hand, one screen at a time, and I often needed an LLM to tell me what to click and what to look for at each step, which always felt tedious. Now Claude drives the browser itself through the Playwright MCP, which makes this much easier, and I look forward to MCP being used for more things and through a wider range of extensions.

## 3. What would I build next?

Hooks (my PR #57) and a read-only `security-reviewer` sub-agent (Barbara's PR #82) already exist, so "next" builds on them:

1. **A smarter guard hook.** The guard matches strings, so it blocks harmless commands, such as a commit message that mentions an env file name. I would make it parse commands, with a test for each false positive we have hit.
2. **A hook for `/log`.** A check that every standup file matches its log entry and that entry numbers have no gaps, so a hand edit is caught too.
3. **A `/standup` skill** that drafts my standup from my merged PRs and commits since the last one, for me to edit and post.
4. **A test-reviewer sub-agent** that checks each `test:` commit covers a PRD rule and the edge cases it names.

I would build the smarter guard hook first. It runs before every tool call in every session, so making it stop blocking harmless commands would help every day.

# HW5 Retrospective: `/add-feature` and the Vercel MCP server

Barbara Louyakis · CS6983 AI Coding, Fall 2026 · OnTrack (Project 3) · Dec 3, 2026 · Issue #99

My parts of HW5 were the `/add-feature` skill (v1 in PR #60, v2 in PR #70) and the Vercel MCP server (PR #93).

## 1. How did the custom skill change my workflow?

`/add-feature <issue>` takes one GitHub issue to a pull request, test first. I used v1 on #20 (PR #61) and #21 (PR #66), and v2 on #22 (PR #79).

**What became easier**

- **Starting an issue.** One command replaced a prompt I used to retype from memory. The plan always arrives in the same shape, and in v2 it lists the decisions the issue leaves open, each with a default. On #22 the plan had six decisions and one question, and I answered all of them in one message: "Do A for the invite code, approving the other suggestions and plan."
- **Keeping TDD honest.** The red commit lands before the green one without my asking, and after each commit the skill says in one sentence which checks ran.
- **Review.** Ziye could check the commits against the plan instead of reading one large diff. The v2 run on #22 took 14 commits, against 28 and 24 for the v1 runs on #20 and #21.

**What surprised me**

v1 did what it said. Every problem was in a place where it said nothing. In the first run, another session switched the checkout to a different branch and one commit landed there. In the second, the change needed database tests, and the skill had no step for them, so the run wrote pgTAP tests on its own and ran them by hand. v2 answers both: it checks the branch before every commit, and it has a database path with `npx supabase test db` as a fifth check.

The v2 run also made good calls that the skill does not spell out. It asked before changing an existing test: an assertion that `rpc` was never called was tighter than the test's name, and it offered two options instead of quietly editing the test. And it said plainly that there were no refactor commits, rather than inventing one to fill the pattern.

**What annoyed me**

- The guard hook blocked a harmless command because a regular expression contained `.*`, which the hook read as an env-file name.
- `npx supabase migration new` hung waiting for input when there was no terminal. v2 runs it with `< /dev/null`.
- The skill stops short of the last steps. I applied the #22 migration to the hosted database by hand, and I still move the board card myself.
- Exported session logs collapse the tool calls, so the evidence did not always show which checks ran.

## 2. What did the MCP integration enable that was not possible before?

Strictly, nothing was impossible before: the Vercel dashboard and CLI show the same data. What is new is that Claude reads it inside the session and checks it against git, so I no longer copy what I see in the dashboard into the conversation.

In the demo, one prompt confirmed that production was built from `f5e0b0a`, the same commit as `origin/main`, that PR #93's preview built from its head commit `b1c9ef7`, and that production had no runtime errors in 24 hours. That took eight read-only calls and about 30 seconds ([`vercel-mcp-demo-calls.md`](vercel-mcp-demo-calls.md)).

**The size of the server is a security cost more than a usability one.** It offers 284 tools. Claude Code loaded only the seven schemas it needed, so the list did not flood the session. But about 120 of the tools change things, such as `create_deployment`, `pause_project` and even `buy_domain`, with my whole account's access. The only thing between Claude and those tools is that none of them are in the allow list, so each call needs my approval. Two smaller costs: the Vercel plugin lists the same tools a second time unless its copy is disabled, and one tool name I had guessed for the setup guide (`get_deployment_build_logs`) did not exist; the real one is `list_deployment_events`.

**The one-hour log limit is a real downside.** On the Hobby plan, both `since: "24h"` and `since: "1h"` were refused. In the first demo, the read that worked covered 50 minutes and returned nothing, because nobody had used the app in that window, so it proved the deploy checks but never showed a log line. I ran a second session to close that gap: six requests to production, then one prompt that read the last 30 minutes ([`vercel-mcp-logs-calls.md`](vercel-mcp-logs-calls.md)). It returned six lines and no errors. It also showed how little the runtime logs hold for this app: every line was the same start-up note from Vercel's runtime, with no status code, because the app logs only errors. Runtime logs are useful here for errors, and `get_runtime_errors` answers for 24 hours even on Hobby; for traffic, the dashboard's request logs are still the place to look.

## 3. What would I build next?

The biggest gap is one the Vercel server cannot see: migrations on the hosted Supabase database. Production can run new code against an old schema until I remember to push.

1. **A hook first.** When a merged pull request adds a migration, flag it, so applying it to the hosted database is not left to memory. In the same change, fix the guard hook's `.*` false positive, with a test for it.
2. **A `/deploy-check` skill.** Wrap the demo prompt (production commit against `origin/main`, the preview's state, runtime errors) and run it after each merge.
3. **A test-writer sub-agent** for the fast-check properties planned for Sprint 2 (#46), next to the existing security reviewer.

I would build the hook first, because a missed migration is the one failure that would break production without any check noticing.

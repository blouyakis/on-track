# Two humans, one Claude: building a team app with guardrails, not just prompts

*1,338 tests, and a partner's review on every pull request into main: the Claude Code setup behind OnTrack*

By Barbara Louyakis and Ziye Huang

*Published on [dev.to](https://dev.to/barbara_louyakis_e001e3b9/two-humans-one-claude-building-a-team-app-with-guardrails-not-just-prompts-28d3) on Dec 15, 2026.*

Every team project ends with the same questions: who did what, when, and how long did it take? We built OnTrack to answer them. It is a shared contribution log: contributors record each piece of work with its date, hours, type and details, and meetings also record attendees, decisions and action items. A project's overseer sees planned and logged hours per contributor, and anyone on the project can download a summary or detailed PDF report.

Two of us built it in four weeks, from Nov 17 to Dec 15, with Next.js 16, Supabase and Vercel, for a graduate course on AI coding, and used it to log our own project. It is live at [on-track-gamma-two.vercel.app](https://on-track-gamma-two.vercel.app), and the code is at [blouyakis/on-track](https://github.com/blouyakis/on-track). You can watch a demo of OnTrack in [our demo video](https://drive.google.com/file/d/18Lcn77X8DRX1TqD5wB-YSzcqYRxSuoA5/view?usp=sharing).

Claude Code wrote most of the code: 88 of our 89 merged pull requests state how much of the change was AI-generated, and the median is 95%. This post is about what made that code something we could trust: rules Claude reads, hooks that run whether or not it remembers, skills that stop for approval, and the other partner reviewing every pull request.

## The repo is the prompt

Our `CLAUDE.md` starts by importing the product requirements:

```
@AGENTS.md
@docs/PRD.md
```

[CLAUDE.md](https://github.com/blouyakis/on-track/blob/main/CLAUDE.md) tells Claude to treat the [PRD](https://github.com/blouyakis/on-track/blob/main/docs/PRD.md)'s "Rules the logic must enforce" as the source of truth and the main target for tests. If a request conflicts with the PRD, Claude stops and asks.

Three rules did most of the work:

- Business rules are pure functions in `src/lib/`, with no React, Next.js or Supabase imports, so they can be tested without a server.
- Access is enforced twice: once in server code, and again in the database.
- A role or project id sent from the client is never trusted; the server looks up the membership itself.

We did not write this file once. It started as the output of `/init` on Nov 18, was rewritten the same day, and changed 12 more times by Dec 2.

![Diagram of our Claude Code setup in three steps. Before it starts, Claude reads CLAUDE.md, the PRD and the skills. While it works, hooks, a security-reviewer sub-agent and MCP servers check it. Before it merges, a pull request goes through CI and the AI review. Barbara and Ziye write the rules, approve the plan and the push, and review every pull request.](setup-diagram.png)

## Guardrails that do not depend on Claude remembering

A rule in prose only works if it is read and followed, so the rules we cared most about also run as [hooks](https://github.com/blouyakis/on-track/tree/main/.claude/hooks):

- **Before a tool runs,** a guard script blocks reading env files, editing the lockfile, pushing to `main`, and any force push. If the guard itself crashes, it blocks the call.
- **After every edit,** Prettier formats the file.
- **When Claude finishes a turn,** the unit tests run, and a failure goes back to Claude to fix.

The guard is not clever. It matches strings, so it misses a command hidden in a variable or a script, and it blocks some harmless ones: it once read `.*` in a regular expression as a glob for an env file. We documented both limits. Blocking too much costs a rephrased command; letting a secret through would cost far more.

## Skills that stop and ask

A skill is a reusable set of instructions that runs as a slash command. We wrote three.

[`/add-feature`](https://github.com/blouyakis/on-track/tree/main/docs/skills/add-feature) takes one GitHub issue to a pull request, test first. It built four of our features. Its first run, on authentication, ended in 28 commits and 315 passing tests, which the reviewer could read one red and green commit at a time.

Only using it showed us the first version was not good enough. Its search for an existing pull request matched four unrelated ones, a database command hung waiting for input no one could give, and when another session switched branches mid-run, one commit landed in the wrong place. Version 2 was written from those runs, and it checks the branch before every commit.

[`/log`](https://github.com/blouyakis/on-track/tree/main/docs/skills/log) turns a pasted Slack thread into an entry in our communication log. Version 1 could only append, so when an entry was filed as a review instead of a standup, we fixed it by hand. Version 2 added `/log fix`, which shows every change as a before and after diff.

[`/open-pr`](https://github.com/blouyakis/on-track/tree/main/docs/skills/open-pr) pushes a finished branch and opens its pull request the same way every time.

All three share one pattern: the skill shows its work and waits for a yes before it writes or pushes. Those stops kept us reviewing instead of rubber-stamping.

## Access control, twice

The visibility rules are plain functions with unit tests. Postgres Row Level Security enforces the same rules in the database, and database tests show a non-member, a contributor and a signed-out visitor each being refused.

Keeping business rules as pure functions made test-driven development with Claude easy. We had 427 tests on Nov 30, 847 on Dec 6, 1,160 on Dec 10 and 1,338 on Dec 13, with 97% line coverage.

The design paid off when we added member removal. Every database policy asks one function, `private.project_role()`, for the current user's role, so removing a member meant one new condition there. Every policy followed, and none was edited ([PR #119](https://github.com/blouyakis/on-track/pull/119)).

## A second pair of eyes that is also Claude

We have two AI reviewers: a read-only [security-reviewer sub-agent](https://github.com/blouyakis/on-track/tree/main/docs/agents) that we run before a pull request is ready, and an AI review in CI on every pull request. Neither replaces the partner's review.

The sub-agent's first run took under three minutes and cost about $1.86. It found nothing blocking, but asked a good question: if an invite code leaks, how does an overseer recover? There was no way to, so that question became a feature.

On that feature's own pull request it found something better: the database hid everything from a removed member, but the server code never checked. Our "enforced twice" rule was enforced once. Nothing leaked, but one loosened policy would have been enough.

The lesson came on [PR #118](https://github.com/blouyakis/on-track/pull/118). The sub-agent only reviews what it is shown. Commits added after its run included a new database read, yet the description still said the whole diff had been reviewed. The AI review in CI marked that gap as blocking, the human review agreed, and the sub-agent ran again. Closing it took all three reviewers.

## Parallel work: worktrees, a coordinator and the Playwright MCP

In the second sprint Ziye built the overseer dashboard and the PDF reports at the same time, each in its own git worktree with its own Claude session, created and run from Orca, a multi-agent IDE. Both features changed the same page, and both merged on the same day [without a conflict](https://github.com/blouyakis/on-track/tree/main/docs/worktrees).

![The overseer dashboard: planned hours, logged hours, the difference and each contributor's share.](dashboard.png)

![A summary PDF report from OnTrack with totals per contributor: planned hours, logged hours, the difference, each contributor's share and their entry count.](summary-report.png)

Worktrees isolate the code, not the database. Both sessions shared one local Supabase stack and competed for its ports, so at first Ziye decided by hand which session ran its database and end-to-end tests, and when.

What changed the pace was a coordinator: one Orca session that hands work to the worktree sessions and keeps track of them. Before, Ziye gave every window the same steps, one at a time: plan first and ask about anything unclear, implement once the plan is agreed, have a review sub-agent check the result, then fix and report back. Now she picks the issues with no open dependencies and says it once. The coordinator starts a worker for each, passes on those steps, and sorts out ports and test runs between them. Questions come back to one place, and each worker reports when its pull request is ready. By Ziye's estimate, this made development at least two to three times faster.

The coordinator does not replace review. Each worker opens a draft pull request, and nothing merges until the other one of us has reviewed it.

The [Playwright MCP server](https://github.com/blouyakis/on-track/tree/main/docs/hw5) let Claude drive a real browser against the running app. On its first run, Claude submitted an entry dated Dec 31, and the app answered "Entry added." Our PRD says a date cannot be in the future, but the unit tests were green: the rule had not been built yet, so nothing could fail. Only a check against the running app could show it. The rule shipped soon after, in [#73](https://github.com/blouyakis/on-track/pull/73).

## An AI feature inside the app: the project digest

Late in the project we added one feature that calls a model itself. Any member can press **Get digest** and get a short summary of the last seven days: who worked on what, and how each person's logged hours compare with their plan. It runs Claude Haiku 5.5 through the Claude Agent SDK (issue [#48](https://github.com/blouyakis/on-track/issues/48), [PR #132](https://github.com/blouyakis/on-track/pull/132)).

We chose the model for the job: summarizing a week of structured entries does not need a large model, and Haiku's summaries were good enough, fast and cheap.

The surprise was that most of the work was taking things away. The Agent SDK is built for agents that read files, run commands and use tools, so we turned all of that off: no tools, no MCP servers, no settings, one turn. We also kept private data out where we could. The model never gets members' email addresses or the entries' link field, and it reads entry text only for the last seven days. Each member goes in under a random alias such as M-K7Q2PX, and the server swaps the aliases back for the members' email addresses before anyone sees the digest. Our first version used "Member 1" and "Member 2", and review caught the flaw: a "Member 2" typed into an entry would have been swapped for a real teammate's email address ([#137](https://github.com/blouyakis/on-track/issues/137)). Anything typed into an entry still goes to the model as written, and the README says so.

## What did not work

**Our CI did not run the database tests.** For the member-removal change, Barbara ran all 135 by hand. One run, on a local database missing an earlier migration, showed a function that signed-out visitors could execute, because the new migration relied on privileges it did not restate.

**Some steps lived only in our heads.** Pushing a migration to the hosted database, moving a board card and ticking acceptance criteria were all manual, with nothing to remind us. On Nov 30, nine closed issues still had unticked boxes.

**The AI review stopped when its credit ran out.** From Dec 3 the review job failed on every pull request. Pull requests went without an AI review until we added funds on Dec 4, and even then a `@claude review` comment did not clear the failed check; re-running the job did.

**We built a log tool and did not log.** Our own project log was empty on Dec 5. We back-filled about 90 entries in two days, with estimated hours. Having the tool did not give us the habit.

## What we would change

1. **Turn every repeated manual step into a skill or a check on day one,** not after it fails twice. `/open-pr` came out of our retrospective, after one pull request was linked to the same issue twice. It checks the branch, drafts the description, verifies the closing keyword and moves the board card ([PR #123](https://github.com/blouyakis/on-track/pull/123)). We should have had it in week one.
2. **Run the database tests in CI.** Access rules that live in the database deserve the same gate as the ones in TypeScript.
3. **Log work the day it happens.** Back-filling meant estimating hours from pull requests and Slack threads up to two weeks old. Same-day logging would have been quicker, and the hours real.

If you are starting a project with Claude Code, spend the first day on the setup, not the first feature. Write down the rules, then make a hook or a check enforce the ones that matter. Make your skills stop and ask. Keep a human on every pull request. A better prompt was never what made us trust the code. We trusted it because every change had to get past the tests, the hooks and both of us.

*OnTrack was built for CS6983 AI Coding at Northeastern University, Fall 2026. We drafted this post with Claude Code and edited it ourselves.*

# Sprint 1 retrospective

- **Sprint:** 2026-11-23 to 2026-12-06
- **Status of this note:** a draft written on Nov 30, with six days of the sprint left. The numbers are as of that day. Both of us edit it, and it is finished on Dec 6 (see "To finish on Dec 6").
- **Planning note:** [`planning.md`](planning.md) · **Tracking issue:** [#19](https://github.com/blouyakis/on-track/issues/19)

## The goal, and where we are

The goal was a deployed app that real users can sign in to, with projects, a log with filters, and editing of one's own entries, and with every pull request going through the full pipeline.

| Part of the goal | Where it stands on Nov 30 |
| --- | --- |
| Sign up, sign in, sign out | Done (#20, PR #61) |
| Create a project, join with an invite code | Done (#21, PR #66) |
| Project log with filters, under the visibility rules | Built, in review (#22, PR #79) |
| Edit and delete your own entries | Not started (#23). It waits for the entry validation rules in PR #73. |
| Deployed, with a preview per pull request | Live since Nov 30 at https://on-track-gamma-two.vercel.app; the PR is in review (#28, PR #78) |
| Full pipeline on every pull request | Done: lint and format, type check, tests with coverage, build, audit, end-to-end (#25), AI review (#27), and Vercel previews |

## What was planned and what happened

| Group | Planned | Done | Open on Nov 30 |
| --- | --- | --- | --- |
| Application (Barbara) | #20, #21, #22, #23, #28 | #20, #21 | #22 and #28 in review, #23 not started |
| Tooling and tests (Ziye) | #24, #25, #14, #27, #29, #55 | all six, plus #26, #50 and #63 | none |
| HW5 (both) | #15, #16, #17, #18 | #15, #16, #17 | #18: the retrospective is drafted (PR #83) |
| Process (both) | #19 | planning note | standups in the app, this retrospective |

Work pulled forward from Sprint 2: the contribution summary rules (#31, done), `/log` v2 (#71, done), the entry validation rules (#32, in review), the security reviewer sub-agent (#35, in review), the security gates (#36, drafted) and the README (#41, drafted).

In numbers, on Nov 30:

- 19 pull requests merged since the sprint began (12 of Ziye's, 7 of Barbara's), and 11 open, 4 of them drafts.
- 427 tests on `main`, with 94% line coverage; 512 with PR #79.
- 12 standup files: 5 of Barbara's and 7 of Ziye's, counting the ones still in open pull requests.

## What went well

- **The order of work held.** Authentication went first because everything else waited on it, and it was merged on day three. Projects followed the same day.
- **The skill did real work.** `/add-feature` built three features (#20, #21, #22), and each run ended in a pull request the other partner could review commit by commit. v2 was written from what the first two runs got wrong.
- **Reviews found real things.** The review of PR #61 changed how sign-out works and led to email confirmation in production. The Playwright MCP run found that a future date was accepted. The security reviewer's first run found that a leaked invite code cannot be recovered from (#81).
- **The tooling was ready early.** Hooks, the AI review, the end-to-end tests and the MCP server were all merged in the first week, so later features ran through them.
- **We deployed a week before the deadline,** which left time to find what only production shows: email delivery, the confirmation link, and migrations on a hosted database.
- **Evidence was saved as the work happened.** Session logs went into the repo with the pull request that used them, not rebuilt at the end.
- **`/log` got better from real use.** In #54 it went through four versions, shaped by three real runs on the Nov 21 thread. v2 (#75) came from entry 23 in #65, which v1 could not correct, and it was then used for real with `/log fix 27` in #76.
- **Parallel worktrees worked.** #72 to #75 were opened together on Nov 29 from separate worktrees and touched different files. #72, #74 and #75 merged within two minutes of each other on Nov 30, with no conflicts.

## What did not go well

- **Pull requests waited in a queue.** On Nov 30 eleven were open at once, most of them waiting on one reviewer. Three had to be stacked on others, because they edit the same files (the README and CLAUDE.md) or continue the same log.
- **Standups were uneven.** Barbara's first three were all on Nov 24. Twice we had to go back and decide whether a message was a standup (entries 23 and 27), because the post was not labelled.
- **The communication log collided with itself.** Two pull requests held log entries at the same time, and the entry numbers had to be worked out by hand (27 to 29 against 30 to 33).
- **Claude Code sessions started in the wrong place.** A session started outside the repo did not load the skills. One started on an old branch loaded an old version of `/log`. Session exports kept landing inside the repo, where a broad `git add` would have committed them.
- **Some steps exist only in our heads.** Pushing a migration to the hosted database, making a new CI job a required check, and moving a card on the board are all done by hand, and nothing reminds us.
- **Acceptance criteria were ticked late.** Nine closed issues still had empty boxes on Nov 30.
- **One criterion could not be met as written.** The no-JavaScript test (#14) ran into a Next.js limitation and was narrowed, with the limit documented in the README.
- **A required check failed for a reason neither of us caused.** A critical `cross-spawn` advisory (dev-only, through ESLint) made `npm audit --audit-level=high` fail on every pull request and on `main`. Ziye opened #88 and #89, a lockfile-only `npm audit fix` (7.0.6 to 7.1.2), at about 01:30 ET on Dec 1. Nothing could merge until #89 merged on Dec 2 at 10:41 ET, and the six waiting pull requests then merged within the hour.

## What we change in Sprint 2

1. **Review the oldest open pull request first, within a day.** Neither of us opens a third pull request while two of our own are waiting, unless it is a draft.
2. **Land shared files quickly.** A change to the README or CLAUDE.md goes in a small pull request of its own and is reviewed first, so nothing has to be stacked on it.
3. **Label every standup "Standup",** and post at most one a day.
4. **One open pull request for the communication log at a time.** The next `/log` run waits for it to merge.
5. **Start each session inside the worktree of its branch,** and export with a full path outside the repo.
6. **Say "adds a migration" in the pull request description.** Barbara pushes it to the hosted database right after the merge.
7. **Tick the acceptance criteria when the pull request merges,** not later.
8. **A fix for a failing required check goes in its own small pull request,** and it is reviewed before anything else.

The roles swap in Sprint 2: Ziye develops (the dashboard #33 and the PDF reports #34), and Barbara owns tooling, security and docs.

## To finish on Dec 6

- Update the two tables and the numbers.
- Add each partner's own notes: this draft was put together from the pull requests, the issues and the communication log, and it does not yet say how the sprint felt to either of us.
- Save the export of the standups logged in OnTrack in this folder.
- Move anything unfinished to Sprint 2 on the board, with a note on the issue saying why.

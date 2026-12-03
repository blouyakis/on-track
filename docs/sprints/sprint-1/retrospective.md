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

## What did not go well

- **Pull requests waited in a queue.** On Nov 30 eleven were open at once, most of them waiting on one reviewer. Three had to be stacked on others, because they edit the same files (the README and CLAUDE.md) or continue the same log.
- **Standups were uneven.** Barbara's first three were all on Nov 24. Twice we had to go back and decide whether a message was a standup (entries 23 and 27), because the post was not labelled.
- **The communication log collided with itself.** Two pull requests held log entries at the same time, and the entry numbers had to be worked out by hand (27 to 29 against 30 to 33).
- **Claude Code sessions started in the wrong place.** A session started outside the repo did not load the skills. One started on an old branch loaded an old version of `/log`. Session exports kept landing inside the repo, where a broad `git add` would have committed them.
- **Some steps exist only in our heads.** Pushing a migration to the hosted database, making a new CI job a required check, and moving a card on the board are all done by hand, and nothing reminds us.
- **Acceptance criteria were ticked late.** Nine closed issues still had empty boxes on Nov 30.
- **One criterion could not be met as written.** The no-JavaScript test (#14) ran into a Next.js limitation and was narrowed, with the limit documented in the README.

## What we change in Sprint 2

1. **Review the oldest open pull request first, within a day.** Neither of us opens a third pull request while two of our own are waiting, unless it is a draft.
2. **Land shared files quickly.** A change to the README or CLAUDE.md goes in a small pull request of its own and is reviewed first, so nothing has to be stacked on it.
3. **Label every standup "Standup",** and post at most one a day.
4. **One open pull request for the communication log at a time.** The next `/log` run waits for it to merge.
5. **Start each session inside the worktree of its branch,** and export with a full path outside the repo.
6. **Say "adds a migration" in the pull request description.** Barbara pushes it to the hosted database right after the merge.
7. **Tick the acceptance criteria when the pull request merges,** not later.

The roles swap in Sprint 2: Ziye develops (the dashboard #33 and the PDF reports #34), and Barbara owns tooling, security and docs.

## Ziye's notes

_Added by Ziye on Dec 2. Barbara's text above is unchanged. Times are Eastern, taken from GitHub._

### Reviews

- **I reviewed twelve of Barbara's pull requests:** #61, #62, #65, #66, #70, #77, #78, #79, #80, #82, #83 and #84.
- **#61 was also our writer/reviewer pull request for #29.** An independent sub-agent reviewed it with C.L.E.A.R. I asked for three revisions before the review was posted with a heading for each part; the evidence is in `docs/writer-reviewer/`.
- **Review lag went both ways.** #65 waited on me from Nov 25 to Nov 29. My #67 to #69, opened late on Nov 25, were approved early on Nov 29. So rule 1 applies to both of us.

### `/log`

- **v1 (#54) went through four versions in the pull request,** shaped by three real runs on the Nov 21 Slack thread.
- **v2 (#75) came from entry 23 in #65,** which v1 could not correct. It was used for real with `/log fix 27` in #76, which also removed a standup file.

### Parallel worktrees (#72 to #76)

- **What went well:** I opened #72 to #75 together on Nov 29 from separate worktrees. They touched different files, so #72, #74 and #75 merged within two minutes of each other with no conflicts.
- **What went wrong:** each session decided things alone, and #73 said "the team decided" that "today" is New York time, which we had never discussed; Barbara blocked on it. Five pull requests in one evening is a lot to review, and #76 needed `main` merged in before it could use `/log` v2 from #75.
- **Next time:** I would list each session's decisions in the standup and open the pull requests in the order they should be reviewed.

### The #14 trade-off

- **The test as written was not possible.** With JavaScript off, a page under `cacheComponents` stays on "Loading…"; before hydration, Next.js 16.4 resumes the prerender without `formState`, so the error is not rendered.
- **I did not build the cookie workaround.** A post-redirect-get with a flash cookie stores user input in a cookie and needs about three files, only for users whose JavaScript never loads.
- **AC2 and AC3 were narrowed with Barbara's agreement.** I proposed the wording on Nov 29, Barbara confirmed it on Nov 30, and the limit is in the README.

### The audit check

- **A critical `cross-spawn` advisory made the required audit check fail on every pull request and on `main`.** I opened #88 and #89 at about 01:30 on Dec 1, a lockfile-only `npm audit fix` (7.0.6 to 7.1.2).
- **Nothing could merge until #89 merged on Dec 2 at 10:41.** The six waiting pull requests merged within the hour.
- **Lesson:** a required check can fail for a reason none of us caused, so its fix goes in a small pull request reviewed first.

## To finish on Dec 6

- Update the two tables and the numbers.
- Add each partner's own notes: this draft was put together from the pull requests, the issues and the communication log, and it does not yet say how the sprint felt to either of us.
- Save the export of the standups logged in OnTrack in this folder.
- Move anything unfinished to Sprint 2 on the board, with a note on the issue saying why.

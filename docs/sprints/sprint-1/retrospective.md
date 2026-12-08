# Sprint 1 retrospective

- **Sprint:** 2026-11-23 to 2026-12-06
- **Status of this note:** drafted on Nov 30 and finished on Dec 6, the last day of the sprint. The numbers are as of Dec 6. Each partner's own notes are at the end.
- **Planning note:** [`planning.md`](planning.md) · **Tracking issue:** [#19](https://github.com/blouyakis/on-track/issues/19)

## The goal, and where we ended

The goal was a deployed app that real users can sign in to, with projects, a log with filters, and editing of one's own entries, and with every pull request going through the full pipeline. Every part of it was met.

| Part of the goal | Where it stands on Dec 6 |
| --- | --- |
| Sign up, sign in, sign out | Done (#20, PR #61) |
| Create a project, join with an invite code | Done (#21, PR #66) |
| Project log with filters, under the visibility rules | Done (#22, PR #79) |
| Edit and delete your own entries | Done (#23, PR #104, merged Dec 4), with its migration on the hosted database |
| Deployed, with a preview per pull request | Done (#28, PR #78): live since Nov 30 at https://on-track-gamma-two.vercel.app |
| Full pipeline on every pull request | Done: lint and format, type check, tests with coverage, build, audit, end-to-end (#25), Gitleaks (since Dec 3), AI review (#27), and Vercel previews |

## What was planned and what happened

| Group | Planned | Done | Open on Dec 6 |
| --- | --- | --- | --- |
| Application (Barbara) | #20, #21, #22, #23, #28 | all five | none |
| Tooling and tests (Ziye) | #24, #25, #14, #27, #29, #55 | all six, plus #26, #50 and #63 | none |
| HW5 (both) | #15, #16, #17, #18 | all four, plus the individual write-ups #90 (Ziye) and #99 (Barbara); both submitted on Dec 5 | none |
| Process (both) | #19 | planning note, standups, communication log, OnTrack entries and export, this retrospective | none; #19 closes with this note |

Work pulled forward from Sprint 2 and finished in Sprint 1: the contribution summary rules (#31), `/log` v2 (#71), the entry validation rules (#32), the security reviewer sub-agent (#35), the security gates (#36), the README (#41) and the coverage threshold (#39). They stay in the Sprint 2 milestone, where they were planned. `/create-pr` (#37) was closed as not planned on Nov 30.

Sprint 2 started early, on Dec 5, so the overseer dashboard (#33) and the PDF reports (#34) were built in parallel worktrees and merged on Dec 6 as Sprint 2 work.

In numbers, on Dec 6:

- 47 pull requests merged from Nov 23 to Dec 6 (24 of Ziye's, 23 of Barbara's), and none open.
- 847 tests on `main`, with 97% line coverage (96% of statements). On Nov 30 it was 427 tests and 94%.
- 17 Sprint 1 standup files: 7 of Barbara's and 10 of Ziye's, each with a communication-log entry.
- 50 communication-log entries.
- OnTrack, used for its own log: 95 entries and 85.5 hours from Nov 17 to Dec 6 (Barbara 51 entries and 48.75 h, Ziye 44 entries and 36.75 h). Most were back-filled on Dec 5 and 6 with estimated hours.

### Export of the OnTrack entries

Made with OnTrack's own PDF reports (#34), with no start date and an end date of Dec 6:

- [Summary report](ontrack-export-summary-2026-12-06.pdf): logged hours, share and entries per contributor.
- [Detailed report](ontrack-export-detailed-2026-12-06.pdf): every entry, newest first.

## What went well

- **The order of work held.** Authentication went first because everything else waited on it, and it was merged on day three. Projects followed the same day.
- **The skill did real work.** `/add-feature` built three features (#20, #21, #22), and each run ended in a pull request the other partner could review commit by commit. v2 was written from what the first two runs got wrong.
- **Reviews found real things.** The review of PR #61 changed how sign-out works and led to email confirmation in production. The Playwright MCP run found that a future date was accepted. The security reviewer's first run found that a leaked invite code cannot be recovered from (#81).
- **The tooling was ready early.** Hooks, the AI review, the end-to-end tests and the MCP server were all merged in the first week, so later features ran through them.
- **We deployed a week before the deadline,** which left time to find what only production shows: email delivery, the confirmation link, and migrations on a hosted database.
- **Evidence was saved as the work happened.** Session logs went into the repo with the pull request that used them, not rebuilt at the end.
- **`/log` got better from real use.** In #54 it went through four versions, shaped by three real runs on the Nov 21 thread. v2 (#75) came from entry 23 in #65, which v1 could not correct, and it was then used for real with `/log fix 27` in #76.
- **Parallel worktrees worked.** #72 to #75 were opened together on Nov 29 from separate worktrees and touched different files. #72, #74 and #75 merged within two minutes of each other on Nov 30, with no conflicts. It worked again for #33 and #34 (PR #110 and PR #111), which both changed the project page and still merged on Dec 6 without a conflict.
- **The last feature made it into the sprint.** #23 (edit and delete) was built with `/add-feature` on Dec 3 and merged on Dec 4, after the entry validation rules it depended on, so all five application issues closed in Sprint 1.
- **The review rhythm settled.** From Dec 2 on, most pull requests were reviewed within a day, with C.L.E.A.R. reviews and a "Decisions for Barbara" section that made open questions easy to settle in the review itself.
- **We used OnTrack for our own log.** The Sprint 1 export above was made with the app's own PDF reports, a day after they were built.

## What did not go well

- **Pull requests waited in a queue.** On Nov 30 eleven were open at once, most of them waiting on one reviewer. Three had to be stacked on others, because they edit the same files (the README and CLAUDE.md) or continue the same log.
- **Standups were uneven.** Barbara's first three were all on Nov 24. Twice we had to go back and decide whether a message was a standup (entries 23 and 27), because the post was not labelled.
- **The communication log collided with itself.** Two pull requests held log entries at the same time, and the entry numbers had to be worked out by hand (27 to 29 against 30 to 33).
- **Claude Code sessions started in the wrong place.** A session started outside the repo did not load the skills. One started on an old branch loaded an old version of `/log`. Session exports kept landing inside the repo, where a broad `git add` would have committed them.
- **Some steps exist only in our heads.** Pushing a migration to the hosted database, making a new CI job a required check, and moving a card on the board are all done by hand, and nothing reminds us.
- **Acceptance criteria were ticked late.** Nine closed issues still had empty boxes on Nov 30.
- **One criterion could not be met as written.** The no-JavaScript test (#14) ran into a Next.js limitation and was narrowed, with the limit documented in the README.
- **The AI review stopped running.** From Dec 3 the review job failed because the Claude Console's paid credit had run out; the promotional credit does not cover it. Pull requests went without an AI review until Barbara added funds on Dec 4, and a `@claude review` comment did not clear the failed check; re-running the job did.
- **OnTrack was not kept up as we went.** We agreed on Nov 30 to log standups in OnTrack from then on, but the project log was still empty on Dec 5. Both of us back-filled about 90 entries in two days, with estimated hours, which is less accurate than logging as we go.
- **Every exchange is written down twice.** Each communication-log entry is also an OnTrack entry, by hand, so the two drift unless someone syncs them.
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
9. **Log in OnTrack on the same day** as the standup, review or pull request, so the Sprint 2 export needs no back-fill.
10. **Proposed by Barbara, still to agree: a skill that pushes the branch and opens the pull request,** with the description, the AI disclosure and the closing-keyword check filled in. It would bring back the idea of `/create-pr` (#37).

The roles swap in Sprint 2: Ziye develops (the dashboard #33 and the PDF reports #34), and Barbara owns tooling, security and docs.

## Finished on Dec 6

- The two tables and the numbers are updated.
- The export of the entries logged in OnTrack is saved in this folder (see "Export of the OnTrack entries").
- Nothing in the Sprint 1 milestone is unfinished, so nothing moved to Sprint 2.
- Each partner's notes are below.

## Barbara's notes

What went well for me was `/add-feature` taking an issue all the way to a pull request, test first, so each feature arrived as red and green commits Ziye could review one by one. The review rhythm with Ziye worked: questions were answered in the review, and decisions were settled within a day. Deploying early meant the problems only production shows came up while there was still time to fix them.

What was hard was the AI review failing when the Console credit ran out, keeping the communication log and OnTrack in sync, and back-filling most of the sprint's entries at the end instead of logging them as we went.

For Sprint 2, I would add a skill that pushes the branch and creates the pull request, so that last step is done the same way every time.

## Ziye's notes

What worked best for me was the Playwright MCP server. Claude could check the running app itself instead of me clicking through it by hand, which saved a lot of manual testing and caught problems early, such as the future-dated entry the app accepted before the unit tests had a rule for it.

What was hard was that worktrees isolate the code but not the database. When #33 and #34 were built in parallel worktrees at the end of the sprint, they shared the same local Supabase stack and competed for its ports, so I had to arrange by hand which session ran its database and end-to-end tests, and when.

For Sprint 2, I would try a coordinator session that organizes the worktree sessions: it hands out the ports and decides the order in which each worktree runs its tests, so parallel work does not collide.

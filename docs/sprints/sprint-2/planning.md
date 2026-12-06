# Sprint 2 planning

- **Dates:** 2026-12-05 to 2026-12-15 (moved up from Dec 7, since Sprint 1's work is nearly done)
- **Roles this sprint:** Ziye develops. Barbara consumes: she reviews the PRs, tests the build, and owns the sprint's docs.
- **Board:** https://github.com/users/blouyakis/projects/4
- **Milestone:** [Sprint 2](https://github.com/blouyakis/on-track/milestone/4), due Dec 15
- **Tracking issue:** [#30](https://github.com/blouyakis/on-track/issues/30)
- **Final deadline:** Project 3 is submitted on Canvas by Dec 15, 11:59pm PT (Dec 16, 2:59am ET).

## Goal

By Dec 15, OnTrack has every feature in the PRD: the overseer dashboard and the PDF reports join what Sprint 1 built, and an overseer can replace a leaked invite code and remove a member. The app is polished and walked through on production as both roles, CI fails when coverage drops below 70%, and Project 3 is submitted with the video, the blog post, both reflections and the showcase form. The bonus items are stretch work: we do them if there is time, and cut them if there is not.

## Where we start

`main` has the Sprint 1 work: sign up and sign in (#20), projects with invite codes (#21), the project log with filters under the visibility rules (#22), editing and deleting your own entries (#23), and the production deploy with a preview per pull request (#28). Every pull request runs eight required checks. On Dec 4, 661 tests pass, with 96.47% line coverage.

Work pulled forward from Sprint 2 and already done in Sprint 1: the contribution summary rules (#31), the entry validation rules (#32), the security reviewer sub-agent (#35), the security gates (#36), the README (#41) and `/log` v2 (#71).

Sprint 1 closes out alongside the start of this sprint: its retrospective is merged, and what is left is all due Dec 6. From #19: back-filling the communication log entries and the merged PRs into OnTrack, the retrospective's two tables and its numbers, each partner's own notes in the retrospective, and the OnTrack export. Outside #19: the HW5 submissions (#90, #99).

## Issues pulled in

### Application (Ziye)

| Issue | What | Priority | Depends on |
| --- | --- | --- | --- |
| #33 | Overseer dashboard: planned and logged hours | high | #31 (done) |
| #34 | PDF reports: summary and detailed | high | #31 (done) |
| #81 | Invite codes: replace a code and remove a member, and mark removed members on the dashboard and in the reports | low | scope agreed (proposed on the issue, Dec 4) and added to the PRD; #33, #34 |

### Tests (Ziye)

| Issue | What | Priority | Depends on |
| --- | --- | --- | --- |
| #39 | Coverage: the 70% threshold in the Vitest config, so CI fails below it, and the figure in the README | medium | none |

### Reviews and docs (Barbara)

| Issue | What | Priority | Depends on |
| --- | --- | --- | --- |
| #38 | Writer/reviewer PR with a C.L.E.A.R. review, on one of Ziye's PRs that Barbara picks | medium | that PR |
| #42 | Technical blog post: Barbara drafts, Ziye edits | medium | #33, #34 |

### Both of us

| Issue | What | Priority | Depends on |
| --- | --- | --- | --- |
| #40 | CLAUDE.md kept up to date, with auto-memory evidence | medium | none |
| #43 | UI polish and production readiness | medium | #33, #34, #81 |
| #44 | Video demonstration, 5 to 10 minutes | medium | #43, the feature freeze (Dec 11) |
| #45 | Individual reflections, showcase form and final submission | high | #42, #44 |
| #30 | This planning note, async standups and the retrospective | medium | none |

### Stretch: the bonus items, only if there is time

This changes the Nov 21 decision (communication log, entry 11), when we committed to #46 and #47 with #48 the first to cut. Now all three bonus items are stretch. They start only when the committed work above is on track. #48 must start before the feature freeze on Dec 11, or it is cut at the freeze. #46 and #47 are cut if they have not started by Dec 13. Each cut gets a note on the issue saying why.

| Issue | What | Who | Before starting |
| --- | --- | --- | --- |
| #46 | Bonus: property-based tests with fast-check (+3) | Ziye | Ask before adding fast-check as a dev dependency |
| #47 | Bonus: mutation testing with Stryker (+3) | Barbara | After #39 and #46, so it measures the final tests |
| #48 | Bonus: Agent SDK project digest (+4) | both, whoever has room | Added to the PRD first; a model and a limit on how often it runs agreed first. It changes the app, so it starts before the feature freeze (Dec 11) and merges by then, or it is cut at the freeze. The first item to cut |

## Order of work

1. This planning note, then #39. Both are small and merge first.
2. #33 and #34, each in its own worktree, built in parallel, with the worktree commands and branch history saved in `docs/` as their acceptance criteria ask. One of the two PRs, which Barbara picks, is the #38 writer/reviewer PR. Meanwhile we agree on #81's scope, and its PRD change goes in as a small PR of its own.
3. #81, once #33 and #34 are merged and its PRD change is in.
4. #43, ending with both roles walked through on the production URL. #40 runs alongside. The stretch items start here if the committed work is on track: #48 has to start and merge before the feature freeze on Dec 11, while #46 and #47 can start up to Dec 13 and carry on after the freeze.
5. Feature freeze on Dec 11, so the video shows what we submit. After it, only fixes merge to the app, and #48 is cut if it has not merged.
6. After the freeze: the video (#44), the blog post (#42) and both reflections (#45).
7. Retrospective, the OnTrack export, the showcase form and the Canvas submission.

## Dependencies and risks

- **#81 changes what #33 and #34 show.** A removed member stays in the members list with a removed flag, and their entries still count. `summarizeContributions` ignores entries whose author is not in the members it is given, so #33 and #34 take their contributor list from `project_members()` and pass every contributor membership. Then #81 only has to add the removed flag and a "(removed)" label in both places, which is part of #81.
- **#81 changes `private.project_role()`,** which every Row Level Security policy relies on. Its PR runs the security reviewer sub-agent and needs a careful review.
- **#33 and #81 add migrations.** No policy or function lets an overseer write `memberships.planned_hours` yet, so #33 adds a `security definer` function that checks the caller is the project's overseer. #81 adds `replace_invite_code`, `remove_member` and `memberships.removed_at`. Each comes with database tests that show a contributor, a non-member and a signed-out visitor being refused. The PR says "adds a migration", and Barbara pushes it to the hosted database right after the merge.
- **#34 adds a dependency.** pdfmake was agreed on Nov 21; we confirm it again when it is installed. It runs only in the browser, so it is loaded when the download button is used, not in every page's bundle. A pure function in `src/lib/` builds the document, and it is written test-first.
- **#33, #34 and #81 all touch the project page.** Whichever merges later merges `main` in and resolves the conflicts, and the PR says so.
- **The video and the blog post need the finished app.** The freeze is on Dec 11, and the video (#44) starts after it. If #43 slips, the stretch items are cut first so the freeze can stay on Dec 11. If the freeze still has to move, it moves before any deliverable is cut.

## How we work

- One branch per issue, named `<type>/<issue-number>-short-description`. Every change reaches `main` through a pull request that the other partner reviews, with C.L.E.A.R. review comments and the AI disclosure in the description.
- An issue is done when it meets the Definition of Done in `docs/PRD.md`.
- Logic in `src/lib/` is written test-first, with `test:`, `feat:` and `refactor:` commits.
- From the Sprint 1 retrospective:
  1. Review the oldest open PR first, within a day. Neither of us opens a third PR while two of our own are waiting, unless it is a draft.
  2. A change to the README, CLAUDE.md or the PRD goes in a small PR of its own and is reviewed first.
  3. Label every standup "Standup", and post at most one a day.
  4. One open PR for the communication log at a time.
  5. Start each session inside the worktree of its branch, and export with a full path outside the repo.
  6. Say "adds a migration" in the PR description.
  7. Tick the acceptance criteria when the PR merges.
  8. A fix for a failing required check goes in its own small PR, reviewed before anything else.

## Standups and the log

- Each of us posts at least 3 async standups during the sprint: what was completed, what is next, and any blocker.
- Each standup is an entry in `docs/communication-log.md` and its own file in `docs/sprints/sprint-2/standups/`, named `YYYY-MM-DD-name.md`. The `/log` skill writes both.
- Every entry in the communication log is also logged in OnTrack with its Type as it happens, plus one Work entry per merged PR for the coding time. Hours follow the PRD's definition.
- Every other meeting and async update between us goes in `docs/communication-log.md`.

## At the end of the sprint

- Retrospective saved as `docs/sprints/sprint-2/retrospective.md`.
- An export of the entries logged in OnTrack, as the PDF report from #34, saved in `docs/sprints/sprint-2/`.
- Each stretch item is done, or cut with a note on the issue saying why.
- Acceptance criteria ticked on every closed issue.

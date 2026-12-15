# Sprint 2 retrospective

- **Sprint:** 2026-12-05 to 2026-12-15
- **Status of this note:** drafted on Dec 11, the day of the feature freeze, updated on Dec 12, Dec 13 and Dec 14, and finished on Dec 15, the last day of the sprint. The numbers are as of Dec 15. Each partner's own notes are at the end.
- **Planning note:** [`planning.md`](planning.md) · **Tracking issue:** [#30](https://github.com/blouyakis/on-track/issues/30)

## The goal, and where we ended

The goal was to have every PRD feature in OnTrack by Dec 15, polished and walked through on production as both roles, with CI failing below 70% coverage and Project 3 submitted with the video, the blog post, both reflections and the showcase form.

| Part of the goal | Where it ended on Dec 15 |
| --- | --- |
| Overseer dashboard: planned and logged hours | Done (#33, PR #111) |
| PDF reports: summary and detailed | Done (#34, PR #110), with the layout polished in #115 (PR #118) |
| Replace the invite code and remove a member | Done (#81, PR #119), with its migration on the hosted database |
| CI fails below 70% coverage | Done (#39, PR #106) |
| Polished and walked through on production as both roles | Done (#43): the font and PDF header (#131, PR #139), then the UI polish, account page and password reset (PR #144, merged Dec 13). Walked through on production as both roles on Dec 13 |
| Video, blog post, reflections, showcase form | The video is done: both parts recorded and edited together, and linked in the README (#44, PR #153, [the video](https://drive.google.com/file/d/18Lcn77X8DRX1TqD5wB-YSzcqYRxSuoA5/view?usp=sharing)). The blog post (#42) is on `main` (PR #124, with the video link and the dashboard screenshot from PR #152) and was published on [dev.to](https://dev.to/barbara_louyakis_e001e3b9/two-humans-one-claude-building-a-team-app-with-guardrails-not-just-prompts-28d3) on Dec 15. Both reflections are merged (PR #142, PR #147). The showcase form is submitted on Dec 15 (#45), with the MIT License it asks for (#157, PR #158) |
| Stretch: property-based tests (+3) | Done (#46, PR #127) |
| Stretch: Agent SDK project digest (+4) | Done (#48, PR #132), merged before the freeze and working in production |
| Stretch: mutation testing (+3) | Done (#47, PR #145): a 93.07% mutation score, and one bug found and fixed |

## What was planned and what happened

| Group | Planned | Done | Open on Dec 15 |
| --- | --- | --- | --- |
| Application (Ziye) | #33, #34, #81 | all three, plus the logo (#120), the Reports section (#115) and the digest follow-ups (#136, #137), and the font and PDF header (#131) | none |
| Tests (Ziye) | #39 | #39, plus #46 (stretch) | none |
| Reviews and docs (Barbara) | #38, #42 | #38; `/open-pr` (#116, Sprint 1 change 10); the blog post is on `main` (PR #124, PR #152) and on dev.to; #149, the spam note from the phone test of #43 (PR #150) | none: #42 closes with the blog publishing PR |
| Both | #40, #43, #44, #45, #30 | #40, #43, #44 (PR #153); both reflections for #45 | #45 (the Canvas submission; the showcase form is submitted), #30 (closed when the sprint ends) |
| Stretch | #46, #47, #48 | #46, #47, #48 | none |

In numbers, on Dec 15:

- 42 pull requests merged into `main` from Dec 5 to Dec 15 (25 of Ziye's, 17 of Barbara's), counting the last export PR (PR #159), which updates these numbers.
- 1,338 tests in 76 files on `main` (847 at the end of Sprint 1), with 97.15% line, 96.13% statement, 92.47% branch and 95.39% function coverage.
- 17 Sprint 2 standup files: 7 of Barbara's (Dec 6, 8, 10, 11, 12, 13 and 15) and 10 of Ziye's (Dec 5, 6, 7 twice, 9, 10, 11 twice, 12 and 15), including both Dec 15 files.
- 96 communication-log entries, 51 of them dated in Sprint 2 (entries 46 to 96), counting entries 93 to 96 from PR #159.
- OnTrack, used for its own log: 231 entries and 184 hours on Dec 15, all dates. Barbara logged 89.25 hours in 109 entries (49%) and Ziye 94.75 hours in 122 entries (51%), against 80 planned hours each.

### Export of the OnTrack entries

The summary and detailed reports for all dates, downloaded from production on Dec 15: [`ontrack-export-summary-2026-12-15.pdf`](ontrack-export-summary-2026-12-15.pdf) and [`ontrack-export-detailed-2026-12-15.pdf`](ontrack-export-detailed-2026-12-15.pdf).

## What went well

- **Every PRD feature shipped before the freeze.** The dashboard and reports on Dec 6, removing a member and replacing the invite code on Dec 8, and the project digest on Dec 10.
- **All three bonus items were done.** Property-based tests with fast-check (#46), the Agent SDK digest (#48), and mutation testing with Stryker (#47), which found a bug in `parsePlannedHours` that the reviews and the properties had missed. The digest went into the PRD first, in a small PR of its own (PR #126), with the model and a daily limit agreed before any code.
- **Reviews kept finding real problems.** The review of PR #119 found a function that signed-out visitors could run. The review of PR #132 found that a "Member 2" typed into an entry could be turned into a real member's name, which became #137 and random aliases in PR #140.
- **A person found the reset-link problem.** The account page and password reset came after the freeze, in PR #144. Ziye's review of PR #144 found that a reset link worked only in the browser that had asked for it. The fix sends a one-time `token_hash` link, so it works on any device. The security reviewer's runs on the fix pointed out that checking the link as soon as it opened would let an email link scanner use it up and allow login CSRF, so it is now checked only when the user presses **Continue to reset your password**; they also asked for frame headers. Both went in before the merge. Testing a reset from a phone after the merge then led to the spam or junk note in the reset and sign-up messages (#149, PR #150).
- **The production checks came before the merge.** The digest needed a program of about 405 MB against Vercel's normal 250 MB limit, so we tested the Large functions beta on PR #132's preview first, then set up Production with its own API key and a spending limit before merging.
- **Sprint 1's changes mostly held.** See "How the Sprint 1 changes went" below.
- **`/open-pr` did what change 10 asked.** It pushes the branch and opens the PR with the description, the AI disclosure and the closing-keyword check, and it opened PR #133.
- **A coordinator session ran the parallel worktrees.** Ziye's idea from the Sprint 1 notes: one session handing out work and ports to the worktree sessions (blog section 7, PR #129).

## What did not go well

- **CI still does not run the database tests.** For PR #119, Barbara ran all 135 pgTAP tests by hand, and one run, on a local database missing an earlier migration, is what showed the grant problem.
- **OnTrack was still not kept up as we went** (change 9). Ziye's entries stopped on Dec 5 and were added on Dec 11; Barbara's Dec 8 to 10 entries were added together on Dec 10.
- **The UI polish (#43) came last.** It waited on every feature, so it was done after the freeze and merged on Dec 13, two days before the end. The blog images and the video waited on it.
- **A click redeployed production instead of the preview.** On Dec 9 a Redeploy in Vercel rebuilt production when a preview was meant. Nothing broke, but we now check the environment before clicking.
- **One build setting made a passing build fail.** With `VERCEL_ANALYZE_BUILD_OUTPUT` set, the digest build failed on the 250 MB limit; it passed again once the variable was removed. It is now a warning in the README.
- **Two standups on one day** (Ziye, Dec 7 and Dec 11), against change 3.
- **Acceptance criteria were ticked late again** (change 7): Barbara ticked #33, #34, #39 and #107 on Dec 8, after they had merged, with Ziye's OK.

## How the Sprint 1 changes went

| Change | How it went |
| --- | --- |
| 1. Review the oldest PR first, within a day | Held: most PRs were reviewed the day after they opened, and the four opened before the freeze were reviewed the same day |
| 2. Shared files in a small PR of their own | Held: the PRD changes for #81 (PR #108) and #48 (PR #126), and the CLAUDE.md line (PR #128) |
| 3. Label every standup, at most one a day | Mostly: all labelled, but two of Ziye's on Dec 7 and two on Dec 11 |
| 4. One open PR for the communication log | Held: PRs #113, #122, #130, #134, #135, #141, #146, #148, #151 and #154 never overlapped |
| 5. Start each session in its worktree, export outside the repo | Held |
| 6. Say "adds a migration" | Held, for #81 and #48; both migrations were pushed to the hosted database before the merge, as agreed |
| 7. Tick the acceptance criteria at merge | Not held (see above) |
| 8. A fix for a failing required check first | Not needed: no required check failed for an outside reason |
| 9. Log in OnTrack the same day | Not held (see above) |
| 10. A skill that pushes and opens the PR | Done: `/open-pr` (#116, PR #123) |

## What we would change next time

Ziye proposed these six on Dec 13. The first three are also the ones in Barbara's notes.

1. Run the database tests in CI (`npx supabase test db`) from the first week, so no one has to run them by hand.
2. Log in OnTrack in the same sitting as the standup or the PR, with a reminder that does it for us.
3. Do the UI polish alongside the features, not after them, so the screenshots and video don't wait on it.
4. Run mutation testing in the first week, not the last, so weak tests show up while we are still writing features.
5. Keep at most two of one person's PRs waiting for review at a time, and open each when it is ready, not in a batch.
6. Tick the acceptance criteria in the PR before it merges, with `/open-pr` reminding the author.

## Barbara's notes

My reviews, done with Claude Code in the C.L.E.A.R. format, kept finding real problems. On PR #119, running the 135 pgTAP tests by hand showed that on a database missing an earlier migration, signed-out visitors could run `set_planned_hours`. On PR #132, I pointed out that a "Member 2" typed into an entry could be turned into a real member's name, which became #137. `/open-pr`, my change from Sprint 1, made every pull request I opened look the same, with the AI disclosure and the closing keyword checked. #43 shipped with the account page and password reset, and I walked through it on production as both roles. Claude was also useful beyond the code: it helped me draft the blog, keep the communication log, and set up and put together my part of the video.

What was hard was keeping OnTrack current. My Dec 8 to 10 entries went in together on Dec 10, and back-filled hours are estimates, not records. Running the database tests by hand was slow too. CI doesn't run pgTAP, so for PR #119 I ran all 135 tests myself, and the problem above only showed up because one of my runs used an incomplete database.

Next time I would do the UI polish as each feature lands, not after the freeze, so the screenshots, the blog and the video don't wait on it. I would add `npx supabase test db` to CI in the first week. And I would log in OnTrack in the same sitting as the standup or the pull request.

## Ziye's notes

What worked best was trying the coordinator from my Sprint 1 notes. One Orca session started a worker for each issue in its own worktree, and every worker went through the same steps: plan without changing files, wait for my approval, implement, run `/code-review medium`, and report back. #131, #136 and #137 were built this way at the same time. Mutation testing with Stryker (#47) also paid off. After I reviewed every surviving mutant and added the missing tests, the score reached 93.07%, and it found a bug that the code review and the fast-check properties had both missed: `parsePlannedHours` accepted `1.0010`.

What was hard was that my pull requests came in bunches. I opened four on Dec 7, and they touched the same files, so I had to work out a merge order. Then I opened three more within 20 minutes in the early hours of Dec 11, just before the freeze. Barbara had to review each batch at once instead of one pull request at a time.

Next time I would run mutation testing in the first week, not the last. The `parsePlannedHours` bug had been in the code since the dashboard merged on Dec 6, and an early run would also have shown which tests were weak while we were still writing features.

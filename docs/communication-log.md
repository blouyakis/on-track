# OnTrack Communication Log

CS6983 AI Coding, Fall 2026, Project 3 (with HW4 and HW5)
Team: Barbara (Bobbi) Louyakis, Ziye Huang

Every meeting, standup and async update between us, in date order. It is the same record we kept as a spreadsheet for Project 2, moved into the repo so it sits next to the work it describes.

## How to add an entry

1. Copy the template below to the end of the file and give it the next number.
2. Fill in every field. Write "None" when a field does not apply, so it is clear it was not skipped.
3. Commit it on the branch you are working on, or on a `docs/` branch if it stands alone. The log does not need its own issue.

Each standup goes in two places: an entry in this log, and its own file in `docs/sprints/sprint-N/standups/`, named `YYYY-MM-DD-name.md` (for example `docs/sprints/sprint-1/standups/2026-11-25-ziye.md`). One file per person per standup keeps us from getting merge conflicts. Once OnTrack is deployed, standups are also logged in OnTrack itself as `standup` entries, and an export is saved in `docs/sprints/` at the end of each sprint.

### Fields

| Field | What goes in it |
| --- | --- |
| Date | `YYYY-MM-DD` |
| Time (ET) | Start time, or a range for a thread, in Eastern Time. Add PT when it helps. |
| Type | One of OnTrack's meeting-style entry types: Meeting, Check-in, Standup, Async update, Planning, Sprint planning, Review, Retrospective. Use Other for anything else. |
| Format | Sync (video), Sync (in person), Async (Slack), or Async (GitHub) |
| Topics discussed | What it was about |
| Decisions made | What we agreed, or "None; informational" |
| Action items (owner) | Who does what next, or "None" |
| Notes | Anything else: what was completed and any blockers |

For a standup, put what was completed in Notes, what is next in Action items, and any blocker in Notes.

Project information only. Leave out anything personal, such as schedules, availability, or what either of us is doing outside the project. Do not paste secrets, keys or passwords into this log.

### Template

```markdown
### N · YYYY-MM-DD · Type

- **Time (ET):**
- **Format:**
- **Topics discussed:**
- **Decisions made:**
- **Action items (owner):**
- **Notes:**
```

## Log

### 1 · 2026-11-17 · Planning

- **Time (ET):** 15:16–19:39
- **Format:** Async (Slack)
- **Topics discussed:** Ideas for Project 3; keeping the scope on the simpler side; Ziye's office hours queue idea; Barbara's idea for a team contribution log with Contributor and Overseer roles; Barbara's draft proposal (name, problem description, target users, six user stories).
- **Decisions made:** Project 3 is OnTrack, a shared contribution log. The proposal is approved as drafted and ready to post in #projects. We will use OnTrack for our own Project 3 log once it is built.
- **Action items (owner):** Barbara: post the proposal in #projects for the professor's approval. Both: break the work into issues and set up the board once it is approved.
- **Notes:** HW4 is due Nov 23 and needs the Project 3 repo, so the idea had to be picked within a day.

### 2 · 2026-11-18 · Planning

- **Time (ET):** 14:02–16:19
- **Format:** Async (Slack)
- **Topics discussed:** Posting the proposal; the work plan with task lists and suggested splits for HW4, HW5 and Project 3; how to keep the commit history and PR reviews balanced, since Project 3 grades can be adjusted by up to 10% for unbalanced contribution; the order of the HW4 setup work.
- **Decisions made:** HW4 uses option B: Barbara does the setup and Part 2, Ziye does Part 3 (TDD) and reviews Barbara's Part 2 PR, and Ziye drafts the reflection for both to edit. HW5: we do the skill together and decide who sets up the MCP server when we get there. Project 3: coding and PR reviews stay roughly even, and the docs, blog and video are split as we go.
- **Action items (owner):** Barbara: post the proposal; create the repo, push the scaffold with Vitest first and add Ziye; then finish CLAUDE.md and the permissions. Ziye: start HW4 Part 3 once added to the repo.
- **Notes:** Completed: work plan shared with Ziye. The visibility rules are pure logic, so Part 3 does not wait on Part 2.

### 3 · 2026-11-18 · Async update

- **Time (ET):** 18:22–20:02
- **Format:** Async (Slack)
- **Topics discussed:** The new repo and how to run it; the finished HW4 setup (CLAUDE.md, `docs/PRD.md`, `.claude/settings.json`, `docs/hw4/`); the conventions that affect Part 3 (branch names, `test:`/`feat:`/`refactor:` commits, pure functions in `src/lib/`); the eleven entry types; Ziye's repo invitation still showing as pending; the project board and issue #4.
- **Decisions made:** The eleven entry types stay as they are. Ziye uses the existing issue #4 for the visibility rules, on the branch `feature/4-visibility-rules`, and can edit its acceptance criteria.
- **Action items (owner):** Ziye: accept the repo invitation; pull, then start Part 3 with the acceptance criteria and the failing tests. Barbara: assign Ziye to #4 and #5 and add her to the board once the invitation is accepted; start Part 2.
- **Notes:** Completed: repo created (https://github.com/blouyakis/on-track) with a Next.js and TypeScript scaffold and Vitest; CLAUDE.md, the PRD and the shared permission rules pushed; board created with the five HW4 issues. The project is on Node 26 (`.nvmrc`), because Vitest 5 did not work with the older Node types. Blocker: Ziye cannot push or be assigned until the invitation is accepted.

### 4 · 2026-11-18 · Async update

- **Time (ET):** 21:01–22:18
- **Format:** Async (Slack)
- **Topics discussed:** Supabase setup (issue #2, PR #6); the CI workflow (issue #7, PR #8) and why it has to merge first; branch protection on `main`; labels and milestones; what Ziye needs to do and in what order; Ziye's review of the database migration.
- **Decisions made:** PR #8 merges before PR #6, because `main` now requires the CI checks and PR #8 adds them. Same workflow as Project 2: one branch per issue, and every PR description has the AI disclosure. Barbara merges #6 herself once its checks have run.
- **Action items (owner):** Ziye: review PR #8, then PR #6; read CLAUDE.md and work on #4; draft the reflection (#5) after Parts 2 and 3 are done. Barbara: update PR #6 after #8 merges so its checks run, then merge it.
- **Notes:** Completed: Ziye accepted the repo invitation (21:57); PR #8 approved and merged by Ziye (https://github.com/blouyakis/on-track/pull/8); PR #6 approved by Ziye after she ran the migration locally and checked Row Level Security as each role against the PRD (https://github.com/blouyakis/on-track/pull/6). `main` is protected: PRs only, one approval, no force pushes, six required checks. Milestones: HW4, HW5, Sprint 1, Sprint 2.

### 5 · 2026-11-18 · Review

- **Time (ET):** 22:58 (Nov 18) – 01:27 (Nov 19)
- **Format:** Async (Slack)
- **Topics discussed:** PR #9 for the visibility rules (issue #4, HW4 Part 3); whether Ziye's annotated session log belongs in that PR; PR #10 for the entry form and project log (issue #3, HW4 Part 2); a known problem in PR #10 when the form is submitted before JavaScript loads and the server rejects it; board access.
- **Decisions made:** Annotated session logs stay in the feature PRs and live in `docs/hw4/`, so all the HW4 evidence is in one place. The no-JavaScript problem gets its own follow-up issue and does not block PR #10.
- **Action items (owner):** Barbara: open the follow-up issue (done, #11); merge PR #10. Ziye: draft the HW4 reflection once #10 is merged.
- **Notes:** Completed: PR #6 merged by Barbara; PR #9 approved by Barbara with two non-blocking comments, then addressed and merged by Ziye (https://github.com/blouyakis/on-track/pull/9); PR #10 opened by Barbara with 12 commits and all six checks passing, then approved by Ziye with a few non-blocking comments (https://github.com/blouyakis/on-track/pull/10); Ziye given write access to the board and assigned to #4 and #5. The close and reopen on PR #6 was only to make the required checks run.

### 6 · 2026-11-19 · Async update

- **Time (ET):** 14:55–15:10
- **Format:** Async (Slack)
- **Topics discussed:** PR #10 merged; Ziye's plan for the HW4 reflection.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: draft the reflection. Barbara: review and edit it.
- **Notes:** Completed: PR #10 merged by Barbara. HW4 is due Sunday, Nov 22.

### 7 · 2026-11-19 · Review

- **Time (ET):** 22:12
- **Format:** Async (Slack)
- **Topics discussed:** PR #12 with the HW4 write-up (issue #5): the reflection, the annotated version of Barbara's issue #3 session log, and an index of all the HW4 evidence.
- **Decisions made:** None; informational. Barbara can edit directly on the branch `docs/5-hw4-reflection`.
- **Action items (owner):** Barbara: check that the notes on her session log are accurate; review the reflection and add her own experience.
- **Notes:** Completed: PR #12 opened by Ziye (https://github.com/blouyakis/on-track/pull/12) with `docs/hw4/reflection.md`, `docs/hw4/entry-form-log-session-annotated.md` and `docs/hw4/README.md`. Barbara's raw session logs are unchanged.

### 8 · 2026-11-20 · Review

- **Time (ET):** 23:58 (Nov 20) – 00:02 (Nov 21)
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's review of PR #12, still in progress; Ziye's fixes for the seven inline comments.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: finish the review and her updates, starting from Ziye's replies.
- **Notes:** Completed: Barbara left seven inline comments on PR #12; Ziye fixed and pushed all seven and replied under each with what changed. PR #12 was approved and merged by Barbara on Nov 21.

### 9 · 2026-11-21 · Async update

- **Time (ET):** 15:42
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's diagnosis of issue #11 (a rejected entry submitted before JavaScript loads shows a Next.js error); the README note in PR #13; the follow-up test in issue #14; the plan to set up the project board for HW5 and Project 3.
- **Decisions made:** None; informational. Issue #11 is documented as a known issue with no code workaround, because the cause is a Next.js 16.4.6 bug that only happens under `next dev`.
- **Action items (owner):** Ziye: review PR #13. Barbara: set up the project board (HW5 issues in Sprint ToDo, Project 3 issues in Backlog, with labels, milestones and assignees) and message Ziye when it is ready to review.
- **Notes:** Completed: diagnosis posted on #11 (https://github.com/blouyakis/on-track/issues/11#issuecomment-7068768693); #11 closed and moved to Done; PR #13 opened, docs only, all six checks passing (https://github.com/blouyakis/on-track/pull/13); #14 opened in the Backlog for the Playwright test with JavaScript off. PR #13 was approved by Ziye and merged later that afternoon. None of this affects HW4, which is fully merged.

### 10 · 2026-11-21 · Planning

- **Time (ET):** 16:20
- **Format:** Async (Slack)
- **Topics discussed:** The project board is ready for Ziye's review, with the HW5, Sprint 1 and Sprint 2 issues and who owns each; the three bonus tasks (#46, #47, #48); what the Agent SDK feature would be; new dependencies; the second skill; where the process docs and async standups live; the API key for the AI review stage.
- **Decisions made:** HW5 is done as a pair; the split only says who leads each part. Barbara takes the Vercel deploy (#28). Async standups and this log are kept in the repo instead of Google. Still open, waiting on Ziye: which bonus tasks to commit to; what the Agent SDK feature is (Barbara suggested a project digest and offered to build it); the new dependencies and the PDF library; which second skill to build.
- **Action items (owner):** Ziye: review the board, her assignments and her issues' acceptance criteria; answer the open questions; say when she is ready for the API key (#27). Barbara: open a PR for the communication log; add the bonus tasks we keep to the work plan and close the ones we drop; add the API key as a GitHub secret when Ziye is ready.
- **Notes:** Completed: 34 issues added to the board (https://github.com/users/blouyakis/projects/4): HW5 #15–#18 in Sprint ToDo, and Sprint 1 (#19–#29, plus #14) and Sprint 2 (#30–#48) in Backlog, each with labels, a milestone and assignees. Sprint 1 runs Nov 23 to Dec 6 and Sprint 2 runs Dec 7 to Dec 15.

### 11 · 2026-11-21 · Planning

- **Time (ET):** 16:40–16:42
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's review of the board and her answers to the open questions from entry 10: assignments, the bonus tasks, new dependencies, the second skill, where standups live, and the API key for #27; submitting HW4.
- **Decisions made:** The assignments stand, and Ziye takes #14 after #25. The new dependencies are approved. Both of us submit HW4 on Canvas separately, in case group submissions do not sync. Ziye proposed the following and Barbara agreed after the thread. Bonus: we commit to #46 (fast-check) and #47 (Stryker), with #46 after #31 and #32, and #48 is the first to cut if time gets short. #48 is the project digest, built by whoever has room. The coverage provider is `@vitest/coverage-v8`. The PDF library is pdfmake, because the document is a plain object that a pure function in `src/lib/` can build and unit-test without rendering. The second skill is `/create-pr`, which enforces the branch name, the pre-commit checks and the AI disclosure. Standups stay in the repo, in two places: an entry in this log, and one file per person per standup in `docs/sprints/sprint-N/standups/` (for example `docs/sprints/sprint-1/standups/2026-11-25-ziye.md`), which avoids merge conflicts.
- **Action items (owner):** Both: submit HW4 on Canvas. Barbara: update the issues and the work plan with these decisions; save the Nov 21 session log as HW5 evidence. Ziye: start Sprint 1 on Nov 23; ask Barbara for the API key when she reaches #27.
- **Notes:** Completed: Ziye approved and merged PR #13 and reviewed the board. HW4 is complete on GitHub. Ziye offered to take #46, and #48 if she has time.

### 12 · 2026-11-21 · Async update

- **Time (ET):** 16:44
- **Format:** Async (Slack)
- **Topics discussed:** The communication log in PR #49 and its ten entries; Barbara's question about having AI update the log automatically, with a `/log` skill as one option; which skill counts as the second skill for #37; submitting HW4.
- **Decisions made:** The log stays in the repo. Both of us submit HW4 on Canvas (confirmed). Ziye proposed building both `/create-pr` and `/log`, since they solve different problems, and Barbara agreed after the thread: either one can count as the second skill and the other is a tool for us. Ziye builds `/log` (#50) and Barbara keeps `/create-pr` (#37).
- **Action items (owner):** Ziye: review PR #49 and check her side of each entry. Ziye: open an issue for `/log` (done, #50). Both: submit HW4 on Canvas.
- **Notes:** Completed: PR #49 opened by Barbara with the log and entries 1 to 10 (https://github.com/blouyakis/on-track/pull/49); entry 11 added to the same PR; the bonus tasks added to the work plan.

### 13 · 2026-11-21 · Async update

- **Time (ET):** 16:53–23:46 (13:53–20:46 PT)
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's follow-up on the decisions in entries 11 and 12; one last log commit that missed the PR #49 merge and went into PR #52; a release as the HW4 submission link.
- **Decisions made:** Barbara proposed that we both submit the `hw4-submission` release link on Canvas, and Ziye agreed. Barbara's agreement to Ziye's proposals, the two skills and the standup rule are already recorded in entries 11 and 12.
- **Action items (owner):** Ziye: review and merge PR #52 and check entries 11 and 12 (done, #52). Ziye: make `/log` write the per-person standup file (#50). Both: submit https://github.com/blouyakis/on-track/releases/tag/hw4-submission on Canvas (Ziye done).
- **Notes:** Completed: the decisions recorded on #46, #47, #48, #26, #34 and #37; Barbara's duplicate `/log` issue closed; #19 and #30 updated with the standup rule, and a comment left on #50 about the per-person file; the `hw4-submission` release made as a fixed snapshot of the repo with links to all four deliverables, so Sprint 1 changes do not affect grading. PR #52 (https://github.com/blouyakis/on-track/pull/52) holds the last log commit, made after Ziye merged PR #49 at 16:47; Ziye approved and merged it at 23:42 and confirmed entries 11 and 12 describe her side accurately. Barbara held off on new log entries until #52 was merged.

### 14 · 2026-11-22 · Review

- **Time (ET):** 01:10 (Nov 22) – 00:45 (Nov 24)
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's PR #53 (Prettier and the coverage report in CI, issue #26) and PR #54 (the `/log` skill, issue #50); how many entries one pasted thread becomes; how `/log` decides that a post is a standup; Barbara's review of both PRs; the new npm scripts missing from the Claude Code allow list.
- **Decisions made:** Ziye proposed that `/log` groups by exchange, not by message (one conversation about one topic is one entry), and Barbara agreed. Ziye proposed that a post labeled as a standup is treated as one, and that `/log` asks first about an unlabeled post that looks like one; Barbara agreed.
- **Action items (owner):** Barbara: run `/log` on this thread and tell Ziye about anything it should handle better, as input for a v2. Ziye: allow `npm run typecheck`, `npm run format:check` and `npm run test:coverage` in `.claude/settings.json` (#55). Ziye: pull `main` before starting anything new (done).
- **Notes:** Completed: PR #53 opened by Ziye (https://github.com/blouyakis/on-track/pull/53), adding Prettier, `format:check` in the CI lint job, and `test:coverage` with the report uploaded by CI; there is no threshold yet, since #39 adds the 70% gate, and the whole repo was reformatted once in its own commit with no behavior changes. PR #54 opened by Ziye (https://github.com/blouyakis/on-track/pull/54) with the `/log` skill. Ziye tested the standup flow on the Nov 21 thread (2 Standup entries, 1 Review entry and two files in `docs/sprints/sprint-1/standups/`), then reverted all of it, since Sprint 1 had not started and Barbara's message was not meant as a standup; the session log is `docs/skills/log/third-run-session.txt`. Barbara approved and merged both PRs on Nov 23 (19:02 and 19:03), which closed #26 and #50, and confirmed that entry 13 describes Barbara's side accurately. Ziye opened #55 for the allow list, leaving `npm run format` out because the #24 hook will format files on edit.

### 15 · 2026-11-24 · Standup

- **Time (ET):** 03:30
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: three PRs opened, for the hooks (#24), the allow list (#55) and the AI review in CI (#27); three questions for Barbara, on the API key for PR #56, the definition of C.L.E.A.R., and the guard hook in PR #57.
- **Decisions made:** None; informational. Barbara's answers are in entry 16.
- **Action items (owner):** Ziye: mark PR #56 ready for review once the API key is in, so its first AI review can run. Barbara: review PR #57 and PR #58, look through PR #56, and answer the three questions (done; see entry 16).
- **Notes:** Completed: PR #57 opened for #24 (https://github.com/blouyakis/on-track/pull/57), with Claude Code hooks that format on edit and run the tests on Stop, plus a PreToolUse guard that blocks what CLAUDE.md forbids (reading `.env` files, hand-editing `AGENTS.md` or `package-lock.json`, pushing to `main`, force pushes); PR #58 opened for #55 (https://github.com/blouyakis/on-track/pull/58), allowing the new npm scripts in the Claude Code settings; PR #56 opened as a draft for #27, the AI review on pull requests in CI (https://github.com/blouyakis/on-track/pull/56). CI is green on all three. Blocker: PR #56 needs an API key before it can run, and adding the secret needs repo-owner access; the steps are in the PR. Ziye offered to split the cost evenly if Barbara's key is used, or to set up a key. Until the course's definition of C.L.E.A.R. is found, the AI review uses Google's Engineering Practices plus Conventional Comments.

### 16 · 2026-11-24 · Review

- **Time (ET):** 16:45
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reviews of PR #56, PR #57 and PR #58; how PR #57 should be merged; the guard hook; the API key for the AI review; where C.L.E.A.R. is defined; the Sprint 1 planning note in PR #59.
- **Decisions made:** The guard hook in PR #57 stays as the default: Ziye proposed it and Barbara agreed. The API key: Barbara agreed to Ziye's offer in entry 15 to split the cost evenly; Barbara creates an Anthropic key with a spend limit and adds it as the `ANTHROPIC_API_KEY` secret, so the key is never sent between us.
- **Action items (owner):** Barbara: create the key and add the secret, then tell Ziye. Ziye marking PR #56 ready after that is already recorded in entry 15. Barbara: word around the guard's env-file block in #20 and #28. Ziye: merge PR #57 with a merge commit, not a squash. Ziye: review PR #59 and change anything in the goal or the order of work that does not match Ziye's understanding. Both: whoever finds the C.L.E.A.R. definition first posts it on #27.
- **Notes:** Completed: Barbara approved PR #58 and PR #57, and left a comment review on PR #56 without approving, only because the workflow has not run yet; PR #59 opened by Barbara with the Sprint 1 planning note (https://github.com/blouyakis/on-track/pull/59). Still open, waiting on Ziye: Barbara asked for the merge commit on PR #57 so the test-then-fix commit pairs stay in the history as TDD evidence, and proposed the C.L.E.A.R. item above. Neither of us has found the definition; Barbara expects it in the Week 12 material, and the Project 3 page asks for it by name in PR reviews, so #29 and #38 need it. The guard blocks any command that names an env file, including commit messages and PR bodies. The goal and the order of work in PR #59 are a draft. Risk from the note: #20 removes the demo sign-in that the E2E tests in #25 and #14 use.

### 17 · 2026-11-24 · Standup

- **Time (ET):** 16:45
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: Sprint 1 started on the board, the reviewed PRs and the Sprint 1 planning note; next, the API key and `/add-feature`.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: add the API key secret for PR #56; write `/add-feature` v1 (#15), then use it on authentication (#20).
- **Notes:** Completed: Sprint 1 started on the board, with Barbara's Sprint 1 issues in Sprint ToDo and #19 open again after it closed by itself when PR #49 merged; PR #56, PR #57 and PR #58 reviewed, with #57 and #58 approved; PR #59 opened with the Sprint 1 planning note. The merge of PR #53 and PR #54 is already recorded in entry 14. Blockers: none.

### 18 · 2026-11-24 · Standup

- **Time (ET):** 20:46
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #57 and PR #58 merged, PR #59 and PR #60 approved, the first AI review run, where C.L.E.A.R. is defined, and one more commit on PR #56 after Barbara's approval; next, #17, #25 and #14; her plan for the #20 / #25 risk from entry 16.
- **Decisions made:** None; informational. Barbara's reply is in entry 19.
- **Action items (owner):** Ziye: merge PR #56 once its checks pass (done, #56). Ziye: work on #17 (Playwright MCP), then #25 (E2E setup), then #14, the order of her Sprint 1 issues in PR #59.
- **Notes:** Completed: PR #58 and PR #57 merged by Ziye, #57 with a merge commit as asked in entry 16, so the test-then-fix commit pairs are in the history of `main`; PR #59 and PR #60 (https://github.com/blouyakis/on-track/pull/60) approved by Ziye, with a few non-blocking comments on each; the AI review ran successfully for the first time, on PR #56 (https://github.com/blouyakis/on-track/actions/runs/45522440037), after Barbara added the API key, and posted its C.L.E.A.R. summary (https://github.com/blouyakis/on-track/pull/56#issuecomment-7149119122); Ziye found the C.L.E.A.R. definition in the Week 11 deck, not Week 12, and posted it on #27, and the AI review now uses it. Barbara approved PR #56; right after, Ziye pushed one more commit, `400c64e`, which only removes the lines in the code that say the framework comes from the course. PR #56 was merged by Ziye at 20:50, which closed #27. Ziye thanked Barbara for covering the $5 for the API key and offered to split the bill if the cost grows. Ziye proposed building #25 on the demo sign-in for now and adapting it if #20 merges first; see entry 19. No blockers reported.

### 19 · 2026-11-24 · Planning

- **Time (ET):** 22:02
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reply to Ziye's standup (entry 18): commit `400c64e` on PR #56; Ziye's review notes on PR #60 and PR #59; a CLAUDE.md exception for the red step; the #20 / #25 risk.
- **Decisions made:** Ziye proposed building #25 on the demo sign-in for now and adapting it if #20 merges first, and Barbara agreed: whichever of #20 and #25 merges second adapts.
- **Action items (owner):** Barbara: put both of Ziye's notes on PR #60 into v2 of `/add-feature`, with the reasons, along with the two from the AI review (one `--label` flag per label, and the red step). Barbara: add #20 under "Depends on" for #28 in her next docs PR. Ziye: say whether the CLAUDE.md exception is OK.
- **Notes:** Completed: Barbara read commit `400c64e` and found it good. Still open, waiting on Ziye: the AI review pointed out that CLAUDE.md says to run all four checks before every commit, but a failing-test commit cannot pass `npm test`; Barbara proposed a one-line exception in CLAUDE.md for the red step. Ziye agreed in her review of PR #60 that the `/add-feature` session logs go in `docs/skills/add-feature/`.

### 20 · 2026-11-24 · Standup

- **Time (ET):** 22:02
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: the comment trigger for the AI review tested, PR #60 and PR #59 merged, and what the review runs have cost so far; next, the first `/add-feature` run, on #20.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: run `/add-feature` for the first time, on authentication (#20), and save the session logs in `docs/skills/add-feature/`. Barbara: log Ziye's update and this reply with `/log`.
- **Notes:** Completed: the comment trigger tested: Barbara commented `@claude review` on PR #60, and the review ran from `main`, posted a summary and three inline comments, and nothing was blocked with the hooks in place, so both triggers work; PR #60 and PR #59 merged by Barbara, both with merge commits; #15 and #27 closed and in Done. The three review runs so far cost about $0.31 together, so the credit will last a long time. The merge of PR #56 is already recorded in entry 18. No blockers reported.

### 21 · 2026-11-24 · Standup

- **Time (ET):** 23:07
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: authentication (#20) ready for review in PR #61 after the first real `/add-feature` run; log entries 18 to 20 in PR #62; #16 started; next, the second `/add-feature` run, on #21, then v2; two questions for Ziye, on her 20:46 message and on lint warnings from the `coverage/` folder.
- **Decisions made:** None; informational. Ziye's answers are in entry 22.
- **Action items (owner):** Barbara: run `/add-feature` a second time, on projects (#21), after PR #61 is merged, then write v2 (#16). Ziye: review PR #61 and PR #62 (done; see entry 23). Ziye: say whether her 20:46 message was meant as a standup (done; see entry 22). Ziye's answer on the CLAUDE.md exception is already an action item in entry 19.
- **Notes:** Completed: PR #61 opened for #20 (https://github.com/blouyakis/on-track/pull/61), from the first real run of `/add-feature`, the action item in entry 20: it read the issue, made a plan Barbara approved, and worked test first, with 28 commits, mostly red/green pairs, and 315 tests passing. A user can sign up, sign in and sign out, and signed-out visitors are sent to the sign-in page; Barbara went through the steps in a browser. The AI review ran on its own when the PR opened and found one non-blocking nitpick (the 72 limit on passwords was counted in characters, not bytes), already fixed on the branch. PR #62 opened (https://github.com/blouyakis/on-track/pull/62) with entries 18 to 20, the two standup files, the session log from the `/log` run, and the "Depends on" fix for #28 from entry 19. #16 started: the session logs for writing v1 and for the first run are saved in `docs/skills/add-feature/`. Heads-up for #25: PR #61 removes the demo sign-in; an E2E test now opens `/sign-in` and fills in the email and password, and the seeded contributor is still in the seed file. Barbara noticed that after `npm run test:coverage`, local `npm run lint` shows warnings from the `coverage/` folder, with CI not affected, and offered to open an issue to add `coverage/` to the ESLint ignores unless Ziye would rather take it, since it follows from #26. Barbara proposed posting the remaining standups on later days, since both of us already had two dated Nov 24; still open. No blockers reported.

### 22 · 2026-11-25 · Planning

- **Time (ET):** 01:02
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's reply to Barbara's standup (entry 21): the CLAUDE.md exception for the red step; whether her 20:46 message on Nov 24 was a standup; the `coverage/` lint warnings; her plan to review PR #61 and PR #62; how the E2E tests in #25 sign in.
- **Decisions made:** Barbara proposed a one-line exception in CLAUDE.md for the red step (entry 19), and Ziye agreed. Barbara offered to open the issue for the `coverage/` ESLint ignores or leave it to Ziye, and Ziye took it, since it comes from #26. Ziye confirmed that her 20:46 message (entry 18) was a standup, so it stays logged as one.
- **Action items (owner):** Barbara: add the one-line exception to CLAUDE.md. Ziye: open a small issue and a PR that add `coverage/` to the ESLint ignores. Ziye: review PR #61 and PR #62 (done; see entry 23). Ziye: have the E2E tests in #25 sign in through `/sign-in` with the seeded contributor.
- **Notes:** Ziye suggested that the same line also cover the type check, because a red test that imports a function that does not exist yet fails `npm run typecheck` too; still open.

### 23 · 2026-11-25 · Standup

- **Time (ET):** 01:50
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: her reviews of PR #61 and PR #62; PR #61 as the Sprint 1 writer/reviewer PR for #29, reviewed with C.L.E.A.R.; PR #64 with the evidence for #29.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: merge PR #61 when ready (done, #61). Barbara: review PR #64 (done, #64).
- **Notes:** Completed: Ziye approved PR #61 and PR #62. Ziye used PR #61 for #29: a separate Claude Code session and a sub-agent reviewed it with C.L.E.A.R., and Ziye read and edited the result before posting, which is why the review has a heading for each part; it has three questions and one nit, all non-blocking. PR #64 opened by Ziye (https://github.com/blouyakis/on-track/pull/64), docs only, with the evidence for #29 in `docs/writer-reviewer/`: the exported reviewing session, the sub-agent's own run, and a short README with the C.L.E.A.R. definition. PR #62 and PR #61 were merged by Barbara on Nov 25 (19:38 and 19:39), which closed #20. Barbara approved PR #64 on Nov 25 (20:59); it was not yet merged when this entry was written.

### 24 · 2026-11-25 · Standup

- **Time (ET):** 22:43
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: her answers to Ziye's review questions on PR #61; her review of PR #64; the second `/add-feature` run, on projects (#21), in PR #66; log entries 21 to 23 in PR #65; a check of the board against GitHub; next, `/add-feature` v2 (#16), then #22, #23 and #28; a question for Ziye on the type of entry 23.
- **Decisions made:** Ziye suggested in entry 22 that the red-step exception in CLAUDE.md also cover the type check, and Barbara agreed. Ziye noted in her review of PR #61 that the proxy matcher should be extended when other public files are added, and Barbara agreed. Ziye's answer on entry 23 is in entry 25.
- **Action items (owner):** Barbara: cover the type check in the same CLAUDE.md line as the red-step exception, as part of `/add-feature` v2 (#16), with the notes from both runs; writing v2 and adding the exception are already action items in entries 21 and 22. Barbara: then work on #22 (visibility rules and filters), #23 (edit and delete entries) and #28 (deploy). Barbara: review the PR for #63 when Ziye opens it. Ziye: review PR #66, running `npx supabase test db` locally for the migration (reviewed and merged; see entry 25). Ziye: review PR #65 and say whether her 01:50 message was meant as a standup (done; see entry 25).
- **Notes:** Completed: Barbara answered Ziye's review questions on PR #61, with the reply on the PR: sign-out now ends only the session on the device in use (scope `local`, commit `b40a4f3`, with a test); email confirmation will be turned on for the hosted project and is now in #28, with the Site URL and email sending setup; the local stack signs with an ES256 key, so the proxy's `getClaims()` verifies tokens without a network call, and checking the hosted project's keys is in #28 too. Barbara's review of PR #64 had one suggestion (a "Revision" bullet for the #61 follow-up) and two nitpicks, all non-blocking. PR #66 opened for #21 (https://github.com/blouyakis/on-track/pull/66), from the second `/add-feature` run, the action item in entry 21: a user can create a project and becomes its overseer, or join with an invite code as a contributor, with 24 commits, 394 tests passing, plus 32 database tests; Barbara went through the steps in a browser, and the AI review found nothing blocking. Only the overseer can see the invite code now, and the database tests are not in CI yet. PR #65 opened (https://github.com/blouyakis/on-track/pull/65) with entries 21 to 23. Board check: every card matches GitHub; Barbara ticked the acceptance criteria on the closed issues, Ziye's included, after checking each one against `main` and the merged PR; one box stays open on #11, the no-JavaScript test, which moved to #14. The merges of PR #61 and PR #62 and the approval of PR #64 are already recorded in entry 23. Blockers: none.

### 25 · 2026-11-25 · Standup

- **Time (ET):** 23:14
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: Barbara's review comments on PR #64 addressed and the PR merged; PR #66 reviewed and merged; her review of PR #65 and the type of entry 23; next, #63, #17 and #25.
- **Decisions made:** Barbara asked in entry 24 whether Ziye's 01:50 message was meant as a standup and offered to change it; Ziye confirmed that it was, so entry 23 becomes a Standup and gets a standup file in `docs/sprints/sprint-1/standups/`.
- **Action items (owner):** Barbara: run `/log` to change entry 23 to a Standup and add its standup file. Ziye: approve PR #65 once that is in. Ziye: open the PR for #63 first, since it is small (done, #67); #17 and #25 after it are already action items in entry 18.
- **Notes:** Completed: Ziye added the "Revision" bullet for the #61 follow-up and fixed both nitpicks from Barbara's review of PR #64 (commit `491febc`), then merged PR #64 at 23:05, which closed #29; Ziye reviewed, approved and merged PR #66 at 23:11, which closed #21. #63 is the issue for the `coverage/` ESLint ignores from entry 22. Blockers: none.

### 26 · 2026-11-25 · Standup

- **Time (ET):** 00:10 (Nov 26)
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup, labeled Nov 25: three PRs opened, for the `coverage/` ESLint ignores (#63), the Playwright MCP server (#17) and the E2E tests (#25); four requests for Barbara; next, #14, #31 and #32.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: review PR #67, PR #68 and PR #69. Barbara: add `e2e` as a required check, which needs repo-owner access (Settings → Rules → Rulesets → Main Branch Protection → Require status checks to pass); the steps are also in PR #69. Barbara: after PR #69 merges, pull `main` and run `npm install` and `npx playwright install chromium` once. Barbara: approve the project MCP server `playwright` when Claude Code asks for it after PR #68 merges. Ziye: open a PR with the day's communication log entries after PR #65 is merged. Ziye: work on #31 (contribution summary rules) and #32 (entry validation rules); #14 is already an action item in entry 18. The `/log` rerun for entry 23 and Ziye's approval of PR #65 are already action items in entry 25.
- **Notes:** Completed: PR #67 opened for #63 (https://github.com/blouyakis/on-track/pull/67): ESLint ignores `coverage/`, so local lint is clean after `npm run test:coverage`; PR #68 opened for #17, HW5 Part 2 (https://github.com/blouyakis/on-track/pull/68), with the Playwright MCP server in `.mcp.json`, the session log and screenshots in `docs/hw5/`, and a setup guide; PR #69 opened for #25 (https://github.com/blouyakis/on-track/pull/69), with Playwright E2E tests against a production build, the contributor path (sign in, add an entry, see it in the log) and a new `e2e` CI job, which passed on its first CI run. CI is green on all three. Ziye reviewed PR #65 and left one comment, the request recorded in entry 25. The merges of PR #66 and PR #64 are already recorded in entry 25. The Playwright MCP run found that an entry dated in the future is still saved; #32 fixes it. Ziye labeled this standup Nov 25; it was posted at 00:10 on Nov 26. Blockers: none.

### 27 · 2026-11-29 · Review

- **Time (ET):** 04:39
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reviews of PR #67, PR #68 and PR #69, and the order to merge them in; the `eslint.config.mjs` conflict on PR #69; when to make `e2e` a required check; commit `6e1c200` on PR #65 for Ziye's comment; why `/log` could not change entry 23 on a rerun; entries 24 to 26 added to PR #65; three questions for Ziye, on entries 23, 25 and 26.
- **Decisions made:** None; informational. Ziye's answers and the merges are in entry 28.
- **Action items (owner):** Ziye: merge PR #67 and PR #68, then fix the `eslint.config.mjs` conflict on PR #69 by keeping both sets of lines, and merge it (done; see entry 28). Barbara: once PR #69 is on `main`, add `e2e` as a required check and tick the last box on #25; adding the check is already an action item in entry 26. Ziye: look at PR #65 again and check entries 23, 25 and 26 (done; see entry 28).
- **Notes:** Completed: Barbara approved PR #67, PR #68 and PR #69 at 04:31; everything in the reviews is non-blocking, and her approval of PR #69 stays after the conflict fix. Barbara pushed commit `6e1c200` to PR #65 for Ziye's comment, the action item in entry 25: entry 23 became a Standup with its file, `docs/sprints/sprint-1/standups/2026-11-25-ziye.md`, and only its heading and Topics line changed. `/log` is append-only and could not make that change on a rerun, so Barbara approved a hand edit as a one-off exception, since entry 23 was not merged yet, and noted it for `/log` v2. Barbara also ran `/log` on the rest of the Nov 25 thread, added entries 24 to 26 with their standup files to PR #65 and updated its title and description, so Ziye's action item in entry 26 to open a PR for those messages is no longer needed. Barbara is waiting for PR #69 before adding the required check, because the other open PRs would otherwise wait on a check their branches do not have. Barbara asked Ziye to confirm entry 25 as a standup (it has Done, Next and Blockers, and makes three Ziye standups dated Nov 25), entry 26's date of Nov 25 with the time written as "00:10 (Nov 26)", and that entries 23, 25 and 26 describe Ziye's side accurately.

### 28 · 2026-11-29 · Standup

- **Time (ET):** 16:58
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: replies to Barbara's review (entry 27) on entries 23, 25 and 26; PR #67, PR #68 and PR #69 merged; PR #65 approved and merged; Ziye's approval of PR #70 and its conflict with `main`; issue #71 for `/log` v2; next, #71, #14, #31 and #32.
- **Decisions made:** Barbara proposed the merge order in entry 27 (PR #67 and PR #68 first, then PR #69 with both sets of lines kept in `eslint.config.mjs`), and Ziye agreed and merged them in that order. Barbara asked in entry 27 whether entries 23, 25 and 26 describe Ziye's side accurately, including entry 25 as a standup and entry 26 dated Nov 25; Ziye confirmed they do, so all three stay as logged.
- **Action items (owner):** Ziye: write `/log` v2 (#71) so it can correct existing entries. Barbara: merge `main` into PR #70, which conflicts with `main` on CLAUDE.md since PR #69, then merge it; Ziye's CLAUDE.md suggestion on it is optional. Barbara adding `e2e` as a required check is already an action item in entries 26 and 27. Ziye's work on #14, #31 and #32 is already an action item in entries 18 and 26.
- **Notes:** Completed: Ziye merged PR #67 at 16:21 (closing #63), PR #68 at 16:46 (closing #17) and PR #69 at 16:54 (closing #25), the action item in entry 27; on PR #68 Ziye addressed all four review points plus one more guard-test fix from a self-review, and on PR #69 Ziye merged `main` in and added the `test:e2e` line to CLAUDE.md. Ziye approved and merged PR #65 at 16:31, the approval from entry 25. Ziye approved PR #70 (https://github.com/blouyakis/on-track/pull/70) at 16:40. Ziye opened #71 (https://github.com/blouyakis/on-track/issues/71) for `/log` v2, from Barbara's note in entry 27. Blockers: none.

### 29 · 2026-11-29 · Standup

- **Time (ET):** 20:18
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #72 to PR #76, opened for #31, #32, #14, #71 and #19; the choices Ziye made in them; four questions for Barbara.
- **Decisions made:** None yet; Ziye's questions wait for Barbara's answers (see Action items).
- **Action items (owner):** Barbara: say whether the proposed AC2 and AC3 wording for #14 works (https://github.com/blouyakis/on-track/issues/14#issuecomment-7265544016); if it does, Ziye updates the #14 checklist. Barbara: say whether entry 27 can stay as Barbara's Nov 29 standup; if not, Ziye switches it back with `/log` v2. Barbara: say whether `step="0.25"` on the hours field was meant as quarter hours; if yes, Ziye makes the server rule match, and if not, a follow-up issue lines up the browser checks with the server rules. Barbara: review PR #72 to PR #76, no rush.
- **Notes:** Completed: PR #72 for #31 (https://github.com/blouyakis/on-track/pull/72), the contribution summary rules behind the dashboard and reports; PR #73 for #32 (https://github.com/blouyakis/on-track/pull/73), the full entry validation rules, run on the server in `createEntry` with each error shown in the form; PR #74 for #14 (https://github.com/blouyakis/on-track/pull/74), an E2E test that an invalid entry posted before hydration is rejected and not saved; PR #75 for #71 (https://github.com/blouyakis/on-track/pull/75), `/log` v2, which can correct an existing entry's Type, fields and standup file, tested on a real run with its session log; PR #76 for #19 (https://github.com/blouyakis/on-track/pull/76), entries 27 and 28 with their standup files. These close the action items for #14, #31 and #32 in entries 18 and 26 and for #71 in entry 28. CI is green on all five, and they touch different files, so they can merge in any order. Choices Ziye made: "today" for entry dates is New York time, since the server runs in UTC; hours allow at most two decimals, to match the `numeric(4,2)` column (0.001 got a generic save error, and 1.234 was saved as 1.23); links must start with http:// or https://, or the log shows them as plain text; validation for the edit action is left to #23, with a note there (https://github.com/blouyakis/on-track/issues/23#issuecomment-7265544326); #14 is narrowed because, with Next.js 16.4, signed-in pages never get past "Loading…" without JavaScript and a form posted before hydration does not show its error, so this is documented in the README instead of building a cookie workaround; `/log` corrections cannot change an entry's number or Date. Blockers: none.

### 30 · 2026-11-30 · Standup

- **Time (ET):** 10:13
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: her reviews of PR #72 to PR #76, with three of them merged; PR #70 merged, which finishes HW5 Part 1; `e2e` as a required check on `main`; PR #77 opened as a draft with session logs; next, #22, #28 and #23, and the HW5 retrospective (#18).
- **Decisions made:** None; informational. Barbara's answers to Ziye's questions from entry 29 are in entry 31.
- **Action items (owner):** Barbara: run #22 (visibility rules and filters) as the first real run of `/add-feature` v2, with #28 (deploy) alongside it, and start #23 (edit and delete entries) after PR #73 merges; working on #22, #23 and #28 is already an action item in entry 24. Barbara: add one more session log to PR #77 before it is ready for review. Barbara: log her Nov 30 messages after PR #76 merges, so the entry numbers do not collide with 27 to 29.
- **Notes:** Completed: Barbara reviewed PR #72 to PR #76, the action item in entry 29; she approved PR #72, PR #74 and PR #75 and merged them at 09:48 and 09:49, which closed #31, #14 and #71. PR #73 and PR #76 each wait for one change (see entry 31), and the other notes in the five reviews are non-blocking. Barbara merged PR #70 at 09:51, the action item in entry 28, which closed #16, so HW5 Part 1 is done. `e2e` is now a required check on `main` and the last box on #25 is ticked, the action item in entries 26 and 27; `main` is green with all four merges together (`e2e`: 2 passed). PR #77 opened as a draft (https://github.com/blouyakis/on-track/pull/77) with two session logs: the `/log` run for entries 24 to 26 and the session where `/add-feature` v2 was written. Barbara proposed starting the HW5 retrospective (#18) this week, with Barbara drafting the skill part and Ziye the MCP part; still open. Blockers: none.

### 31 · 2026-11-30 · Review

- **Time (ET):** 10:13
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's answers to Ziye's questions in entry 29: the AC2 and AC3 wording for #14; the Type of entry 27; `step="0.25"` on the hours field; "today" for entry dates in PR #73.
- **Decisions made:** Ziye proposed new AC2 and AC3 wording for #14 in entry 29, and Barbara agreed and confirmed it on the issue (https://github.com/blouyakis/on-track/issues/14#issuecomment-7281904540). Ziye offered in entry 29 to switch entry 27 back with `/log` v2, and Barbara asked for that: entry 27 goes back to Review, because that message was a review hand-off, not a standup. Ziye asked in entry 29 whether `step="0.25"` on the hours field meant quarter hours; Barbara answered that it was a browser convenience, not a rule, so Ziye's server rule stays as it is.
- **Action items (owner):** Ziye: change entry 27 back to Review with `/log fix 27` on PR #76, which also removes its standup file. Ziye: change "today" in PR #73 (see Notes). Barbara: approve PR #73 and PR #76 as soon as each change is in. Barbara: line up the browser checks on the hours field with the server rules in #23.
- **Notes:** Still open, waiting on Ziye: Barbara asked that "today" for entry dates be the latest date anywhere (the date at UTC+14) instead of New York time, so nobody is told their own today is in the future; her review of PR #73 has the reasoning and what it changes in the tests. Barbara noted that `/log fix 27` is a real correction for v2 and that it covers removing a standup file.

### 32 · 2026-11-30 · Async update

- **Time (ET):** 11:19
- **Format:** Async (Slack)
- **Topics discussed:** OnTrack is deployed (#28): the live app; how Vercel, the hosted Supabase project, email confirmation and token signing are set up; what changes for our workflow (one database for production and previews, migrations pushed by hand, preview links open without a Vercel login); PR #78.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: review PR #78. Ziye: on her next push to PR #73 or PR #76, check that Vercel posts a preview link and that it opens for her. Ziye: flag migrations in her PR descriptions. Barbara: run `supabase db push` from `main` after a PR that adds a migration merges.
- **Notes:** Completed: OnTrack is deployed at https://on-track-gamma-two.vercel.app, the action item for #28 in entries 24 and 30. Vercel is connected to the repo: every PR gets a preview build with its URL in a comment, and a merge to `main` deploys to production. Production uses a hosted Supabase project with both migrations applied and the seed not loaded, so the demo account does not exist there; to try the app, sign up with your own email. Email confirmation is on, the follow-up from entry 24: the link in the email lands on the sign-in page, and Barbara tested it with an address outside the Supabase team. Confirmation emails go through custom SMTP, because Supabase's built-in sender only delivers to team members. The hosted project signs tokens with an asymmetric key, so `getClaims()` verifies sessions without a call to Supabase, which answers Ziye's question on PR #61 (entry 24). PR #78 opened (https://github.com/blouyakis/on-track/pull/78) with the README deployment section and one `.prettierignore` rule; it closes #28. Things to know: production and previews share one database, so anything created in a preview is real data; until Barbara pushes a new migration, production runs new code against the old schema; Barbara turned off the Vercel login on preview links so Ziye and the graders can open them; the confirmation link works once, and if it says it is invalid or expired, the address is usually confirmed already. Barbara could not confirm that previews work for a collaborator's pushes.

### 33 · 2026-11-30 · Planning

- **Time (ET):** 12:01
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's proposal for logging standups in OnTrack itself now that it is deployed (#19), and whether to back-fill the earlier Sprint 1 standups; whether `/create-pr` (#37) is still needed; PR #78 and PR #79 for review; what is still open with Ziye.
- **Decisions made:** None yet; Barbara's proposals wait for Ziye's answers (see Notes).
- **Action items (owner):** Ziye: answer on the standups proposal and the back-fill, on #37, and on the split for the HW5 retrospective (#18), due Dec 6. Ziye: review PR #79. Ziye's review of PR #78, her changes to PR #73 and PR #76, the preview check and flagging migrations are already action items in entries 31 and 32.
- **Notes:** Still open, waiting on Ziye: Barbara proposed that she creates one project on production with a shared project account as the overseer, since an overseer cannot add entries; that each of us signs up at the live app with our own email and joins with the invite code Barbara sends; that from Nov 30 each standup also goes in as a Standup entry with a link to its standup file; and that at the end of the sprint we save screenshots of the log in `docs/sprints/`, until the PDF report (#34) exists. Barbara asked whether to back-fill the earlier Sprint 1 standups or only log from now on. Barbara proposed closing or shrinking #37 and putting the time into Sprint 2 features, because the assignment asks for two skills with one iterated, and `/add-feature` and `/log` are both at v2 with run logs. The HW5 retrospective split is the proposal in entry 30. Completed: PR #79 opened for #22 (https://github.com/blouyakis/on-track/pull/79), the project log filters, from the first real run of `/add-feature` v2, the action item in entry 30; its migration is already applied to the hosted database so the preview works, and Barbara asked that any change to it be a new migration, not an edit to the file. Barbara ticked the acceptance criteria on our closed issues, Ziye's included, after checking each against `main`; #14 has the new AC2 and AC3 wording, so Ziye does not need to update its checklist, the step from entry 29.

### 34 · 2026-11-30 · Async update

- **Time (ET):** 13:37–14:07
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's update on what she opened on Nov 30 and the order to look at it: the HW5 retrospective draft in PR #83, with an MCP section written from PR #68; PR #80 with entries 30 to 33; the security-reviewer sub-agent in PR #82 and the issue it raised (#81); PR #77 ready for review; three drafts, PR #84 to PR #86; the merge order; a one-time setup step for Gitleaks; reviewing the oldest PR first in Sprint 2.
- **Decisions made:** None; informational. Ziye's answers to the open questions are in entry 36.
- **Action items (owner):** Ziye: change anything in section 2 (MCP) of PR #83 that does not match how she saw it, as comments or commits on the branch (done; see entry 37). Ziye: review PR #82, PR #77 and PR #80 (done; see entry 35). Ziye: look at the drafts PR #84, PR #85 and PR #86 when there is time. Both: once PR #84 is in, run `brew install gitleaks` and `git config core.hooksPath .githooks` once. Ziye's reviews of PR #78 and PR #79 and her changes to PR #73 and PR #76 are already action items in entries 31 to 33.
- **Notes:** Completed: PR #83 opened (https://github.com/blouyakis/on-track/pull/83) with the draft of the HW5 retrospective and the evidence index; PR #80 opened (https://github.com/blouyakis/on-track/pull/80) with entries 30 to 33, on top of PR #76; PR #82 opened for #35 (https://github.com/blouyakis/on-track/pull/82), a security-reviewer sub-agent with its first run, which reviewed PR #79 and found nothing blocking, with the report as a comment on PR #79; one thing it raised is now #81 (https://github.com/blouyakis/on-track/issues/81): an invite code cannot be changed and a member cannot be removed. PR #77 (entry 30) is ready for review, with four skill session logs and the write-ups of the first v2 runs. Drafts opened: PR #84 for #36 (https://github.com/blouyakis/on-track/pull/84), the security gates: a Gitleaks pre-commit hook and CI job, security criteria in the Definition of Done, and OWASP notes in CLAUDE.md; PR #85 for #41 (https://github.com/blouyakis/on-track/pull/85), the README with the architecture diagram; PR #86 (https://github.com/blouyakis/on-track/pull/86), a first draft of the Sprint 1 retrospective, written from the PRs and the log, whose "went well", "didn't" and "change in Sprint 2" lists are proposals. PR #73 and PR #76 unblock the most: #23 waits on PR #73, and PR #80 sits on PR #76. Merge order where it matters, since these PRs sit on each other: PR #82, then PR #84, then PR #85 (after PR #78); PR #76, then PR #80; PR #77, then PR #83. Barbara proposed in the Sprint 1 retrospective draft that we review the oldest PR first in Sprint 2; still open. PR #78, PR #79, the ticked acceptance criteria and the three open questions are already recorded in entries 32 and 33.

### 35 · 2026-11-30 · Standup

- **Time (ET):** 16:49
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: the "today" change on PR #73 and the entry 27 correction on PR #76 done; PR #77, PR #78, PR #79, PR #82 and PR #80 reviewed and approved; preview links checked; next, PR #83, the Sprint 1 retrospective (PR #86), #33 and #34, then Sprint 2 planning.
- **Decisions made:** None; informational. Ziye's answers to Barbara's questions are in entry 36.
- **Action items (owner):** Ziye: read PR #83 and review or edit section 2 (done; see entry 37), then add notes on the Sprint 1 retrospective draft (PR #86). Ziye: work on #33 (overseer dashboard) and #34 (PDF reports) in parallel worktrees. Ziye: put together the Sprint 2 planning once HW5 and Sprint 1 are wrapped up. Barbara: merge PR #80 after PR #76, with `main` merged in first. Barbara's approval of PR #73 and PR #76 is already an action item in entry 31.
- **Notes:** Completed: PR #73 now takes "today" as the date at UTC+14, with the red test first (commits `85a0971` and `68b82a0`), the change Barbara asked for in entry 31; the PR says "Part of #32", and Ziye posted a note on #23 on how the edit action should call it (https://github.com/blouyakis/on-track/issues/23#issuecomment-7291433586). Entry 27 is back to a Review and its standup file is removed on PR #76, done with `/log fix 27` (commit `55e1d77`), the action item in entry 31; the session log is saved as `/log` v2 evidence. Ziye reviewed and approved PR #77, PR #78, PR #79, PR #82 and PR #80, the review action items in entries 32 to 34, and merged PR #82, PR #79, PR #77 and PR #78 between 15:51 and 15:55, which closed #35, #22 and #28. Vercel posts a preview link on Ziye's pushes and it opens for her, so previews work for collaborators, the check from entry 32. Ziye signed up on production and can sign in. Blockers: none.

### 36 · 2026-11-30 · Planning

- **Time (ET):** 16:49
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's answers to Barbara's open questions from entry 33: logging standups in OnTrack and back-filling the Sprint 1 standups; closing #37 (`/create-pr`); the split for the HW5 retrospective (#18).
- **Decisions made:** Barbara proposed in entry 33 that from Nov 30 each standup also goes into OnTrack as a Standup entry, and Ziye agreed. Barbara asked whether to back-fill the earlier Sprint 1 standups, and Ziye answered yes and offered to back-fill them. Barbara proposed closing #37, and Ziye agreed. Barbara proposed the split for the HW5 retrospective in entries 30 and 33, and Ziye agreed; with Barbara's draft in PR #83, Ziye reviews and edits section 2.
- **Action items (owner):** Ziye: join the OnTrack project once Barbara sends the invite code. Ziye: back-fill the Sprint 1 standups in OnTrack.
- **Notes:** The setup (one project with a shared overseer account, each of us joining with the invite code) is Barbara's proposal in entry 33. #37 was still open on GitHub when this entry was written.

### 37 · 2026-11-30 · Review

- **Time (ET):** 17:10
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's edits to the HW5 retrospective draft (PR #83): section 2 (MCP) and the `/create-pr` paragraph in section 3; next, a check of PR #83 against the HW5 requirements and syncing our standups and log entries into OnTrack.
- **Decisions made:** None; informational. The decision not to build `/create-pr` is recorded in entry 36.
- **Action items (owner):** Ziye: check PR #83 item by item against the HW5 requirements, length included, and tell Barbara what she finds. Ziye: then sync our standups and log entries into the new OnTrack project; back-filling the Sprint 1 standups is already an action item in entry 36.
- **Notes:** Completed: Ziye pushed edits to section 2 of PR #83, the action item in entries 34 and 35 (commits `96ae1b8` and `9d31296`): "found" became "confirmed" for the future-date gap; the guard-test sentence now also mentions connection-string passwords; the #73 line reads "PR #73 adds it", so it stays true whether or not PR #73 has merged; and a short comparison with Project 2 in the "we" voice. Ziye updated the `/create-pr` paragraph in section 3 to say we decided not to build it (commit `87a66ba`). Ziye approved PR #83 at 17:11.

### 38 · 2026-12-02 · Standup

- **Time (ET):** 11:58
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: seven PRs merged in the order Ziye asked for; her changes on Ziye's branches (the PR #76 conflict, and the PR #87 retarget and CI restart); PR #91 for Ziye's OWASP nit; a question and three proposals for Ziye (Gitleaks as a required check, the HW5 split, and what hours means in OnTrack); next, PR #85 and the Sprint 1 retrospective (PR #86).
- **Decisions made:** None; informational. Ziye's answers are in entry 39.
- **Action items (owner):** Ziye: review PR #91 (done; see Notes). Ziye: pull `docs/19-log-entries-34` before reusing it locally. Barbara: fix Ziye's line 196 nit on PR #85 and check the diagram, then mark it ready (done; see entry 41). Barbara: add her notes to the Sprint 1 retrospective (PR #86) before Dec 6. Barbara: join the OnTrack project with the invite code. Ziye's notes on PR #86, now asked for before Dec 6, are already an action item in entry 35, and the Gitleaks setup once PR #84 is in is already an action item in entry 34.
- **Notes:** Completed: Barbara merged PR #89 (closing #88), PR #73, PR #83, PR #76, PR #80, PR #87 and PR #84 (closing #36) between 10:41 and 11:40, in the order Ziye asked for. Ziye caught the critical cross-spawn advisory that failed `npm audit` (#88) and fixed it in PR #89. On PR #76, Barbara resolved the conflict in `docs/skills/log/README.md` by keeping both rows and both sections. On PR #87, she changed the base to `main` after PR #80 merged and merged `main` in so `npm audit` picked up the fix; CI did not start after that push because of a GitHub Actions outage, so she closed and reopened the PR to trigger it. PR #91 opened (https://github.com/blouyakis/on-track/pull/91) for Ziye's OWASP nit on PR #84, adding "(2021)" to the heading in CLAUDE.md, because PR #84 merged before Barbara got to it. Ziye set up the OnTrack project. Proposals for Ziye, answered in entry 39: Barbara asked whether to make Gitleaks a required check on `main`, like `e2e`, and leaned yes. Since the professor said to use a different server, she proposed that each of us has our own MCP server for HW5: Ziye keeps Playwright (#17, PR #68), Barbara connects the Vercel MCP server, `/log` is Ziye's skill and `/add-feature` is Barbara's for Part 1, and Barbara's evidence and retrospective go in `docs/hw5/barbara/`. She asked whether to split #18 into one issue each. For OnTrack, she proposed that hours be the time the entry's own activity took, not the time since the previous entry, so a Standup does not show hours that were really spent coding; that every entry in this log is synced, not only the standups; that AI estimates from the PRs, commits and log are OK as long as each back-filled entry says "Hours estimated" in its details; and that a short definition of hours goes into the PRD through a PR. PR #91 was approved and merged by Ziye on Dec 2 at 16:46. Blockers: none reported.

### 39 · 2026-12-02 · Planning

- **Time (ET):** 22:30
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's reply to Barbara's standup (entry 38): Gitleaks as a required check; the HW5 split and what happens to #18; what hours means in OnTrack, which entries we sync, and AI estimates; the PR for the hours definition; her notes on the Sprint 1 retrospective.
- **Decisions made:** Barbara asked in entry 38 whether to make Gitleaks a required check on `main`, and Ziye agreed, since it already runs and passes on every PR. Barbara proposed the HW5 split in entry 38, and Ziye agreed: the Playwright MCP server and `/log` are Ziye's, and the Vercel MCP server and `/add-feature` are Barbara's; Ziye's individual issue is #90, with her evidence and retrospective in `docs/hw5/ziye/`, mirroring `docs/hw5/barbara/`. Barbara proposed in entry 38 that hours be the time the entry's own activity took, and Ziye agreed: a Standup or Review counts only the time it took, and coding goes in separate Work entries. Barbara proposed syncing every log entry and marking back-filled AI estimates "Hours estimated" in the details, and Ziye agreed. Barbara proposed a short definition of hours in the PRD through a PR, and Ziye agreed and offered to open it.
- **Action items (owner):** Ziye: open the PR with the definition of hours for the PRD (done, #95). Ziye: set up Gitleaks locally (done; see entry 40). Barbara: make Gitleaks a required check on `main` (done; see entry 41). Barbara: open an issue for her individual HW5 submission (done, #99). Ziye's notes on PR #86 are already an action item in entries 35 and 38.
- **Notes:** Ziye suggested about one Work entry per PR for coding time. Ziye suggested closing #18 or keeping it for anything we still share; still open, and #18 was still open on GitHub when this entry was written.

### 40 · 2026-12-03 · Standup

- **Time (ET):** 00:38
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #93 approved; her notes added to the Sprint 1 retrospective (PR #86); Gitleaks set up locally; #94 and PR #95 for the hours definition; PR #96 with her HW5 write-up; next, #33, #34 and the Sprint 2 planning (#30).
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: review PR #86, PR #95 and PR #96, no rush (done; see entry 41). Ziye's work on #33 and #34 in parallel worktrees and the Sprint 2 planning (#30) is already an action item in entry 35.
- **Notes:** Completed: Ziye reviewed and approved PR #93 (https://github.com/blouyakis/on-track/pull/93), Barbara's Vercel MCP server. Ziye added her notes to the Sprint 1 retrospective in PR #86 (https://github.com/blouyakis/on-track/pull/86), folded into Barbara's sections without changing her lines, and marked it ready for review, the action item in entries 35 and 38. Ziye set up Gitleaks locally (`core.hooksPath` set to `.githooks`), the setup step in entry 34, and the hook found no leaks on her last commit. Ziye opened #94 (https://github.com/blouyakis/on-track/issues/94) and PR #95 (https://github.com/blouyakis/on-track/pull/95) for the hours definition in the PRD, the action item in entry 39; she changed "must" to "should" for "Hours estimated", so it reads as a convention for contributors and not something the app checks. PR #96 opened (https://github.com/blouyakis/on-track/pull/96) with Ziye's individual HW5 write-up in `docs/hw5/ziye/`, part of #90. Blockers: none.

### 41 · 2026-12-03 · Standup

- **Time (ET):** 11:14
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: six PRs merged and four issues closed; her reviews; Gitleaks as a required check; the Vercel MCP demo; the commit on PR #93 after Ziye's approval; board updates; #94; PR #101 and PR #102 for review; next, the HW5 submission, #23 and back-filling OnTrack; a question for Ziye about #23.
- **Decisions made:** Ziye changed "must" to "should" for "Hours estimated" in PR #95 (entry 40), and Barbara agreed: she approved and merged it, and noted on #94 that we went with "should".
- **Action items (owner):** Ziye: review PR #101 and PR #102, no rush. Ziye: look at commit `dfc2b02` on PR #93, which came after her approval. Ziye: say whether #23 fits before Dec 6 or moves to Sprint 2. Barbara: submit HW5 on Canvas once PR #102 merges. Barbara: run `/add-feature 23` (edit and delete entries) before Dec 6, or move #23 to Sprint 2 with a note. Barbara: start back-filling in OnTrack now that the hours definition is merged. Barbara joining the project is already an action item in entry 38.
- **Notes:** Completed: Barbara merged PR #95 and PR #98 at 10:40, PR #85, PR #86 and PR #93 at 10:50–10:51, and PR #96 at 10:52; #41, #92, #94 and #97 are closed. Barbara approved PR #95, PR #96 and PR #98 and commented on PR #86, the reviews requested in entry 40. PR #98 (https://github.com/blouyakis/on-track/pull/98) fixed the `/log` frontmatter, which did not parse as YAML at the `: ` after `fix <entry number>`. Gitleaks is now a required check on `main`, the action item in entry 39, and the README lists all eight required checks. Barbara ran the Vercel MCP demo: production was built from the same commit as `origin/main`, PR #93's preview was built from its head, and there were no runtime errors in 24 hours; the Hobby plan keeps logs for only one hour, so she ran a second session to show an actual log read. Correction to the setup guide: `get_deployment_build_logs` does not exist, and the right tool is `list_deployment_events`. Ziye's approval on PR #93 was on `b1c9ef7`, the commit before the demo evidence (`dfc2b02`). Board: added #88, #90, #94 and #97, which were missing; moved #32 to In Progress, since PR #73 did the create action and the edit box waits on #23; moved #90 to In Progress, since only the Canvas submission is left; ticked the acceptance boxes on the issues closed that day. #99 opened (https://github.com/blouyakis/on-track/issues/99) for Barbara's individual HW5 submission, the action item in entry 39. PR #101 opened (https://github.com/blouyakis/on-track/pull/101): the README's MCP section now covers both servers, plus Barbara's two nits in the Sprint 1 retrospective ("neither of us", and ET on the times); it closes #100. PR #102 opened (https://github.com/blouyakis/on-track/pull/102) with Barbara's HW5 retrospective, evidence index and the log-read session, part of #99. Barbara proposed running `/add-feature 23` before Dec 6, or moving #23 to Sprint 2 with a note, and asked Ziye, since Sprint 2 is Ziye's development sprint; still open. Blockers: none.

### 42 · 2026-12-04 · Review

- **Time (ET):** 07:58
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's request for Ziye's review of four PRs, in order of priority: PR #104 for #23 (edit and delete your own entries, the last Sprint 1 feature), PR #102 (Barbara's HW5 write-up, part of #99), PR #101 (the README MCP section and Ziye's two retrospective nits from #86, closing #100) and PR #103 (entries 38 to 41 and the Dec 2 and Dec 3 standups, part of #19); what to look at in PR #104; whether PR #104 finishes #32.
- **Decisions made:** None; informational. Ziye's answers are in entry 43.
- **Action items (owner):** Ziye: review PR #104, PR #102, PR #101 and PR #103 in that order, with PR #102 merged by Dec 6 (done; see entry 43). Ziye: check that entries 39 and 40 describe her messages correctly. Barbara: push the PR #104 migration to the hosted database when it merges (done; see entry 47).
- **Notes:** Completed: PR #104 opened for #23 (https://github.com/blouyakis/on-track/pull/104), so #23 stays in Sprint 1, the open question in entry 41: an entry is edited in place, and Delete asks "Delete this entry?" before it removes anything; the server checks ownership with `canModifyEntry`, and a new migration limits updates to the entry's own fields; 54 database tests in `entries.test.sql` pass locally; the security reviewer found nothing blocking; all required checks pass, and Ziye's add-entry E2E tests still pass. Barbara asked Ziye to look at the migration, the edit mode in `entry-form.tsx` and the two mocks added to the tests. The AI review job failed before it started, so Ziye's review is the only one on PR #104. PR #102 (https://github.com/blouyakis/on-track/pull/102) has the retrospective, the evidence index and the second Vercel MCP log session; its E2E failure was a CI runner problem, and Barbara re-ran it. PR #103 opened (https://github.com/blouyakis/on-track/pull/103). PR #101 and PR #102 were opened in entry 41. Barbara asked whether she could tick #32's boxes and close it once PR #104 merges, since PR #104 meets its last box ("the edit action calls validateEntry"); see entry 43.

### 43 · 2026-12-04 · Standup

- **Time (ET):** 13:30–13:32
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #101 to PR #104 approved and merged; #23, #100 and #32 closed; commit `dfc2b02` on PR #93 checked; next, HW5 on Canvas and the Sprint 2 plan.
- **Decisions made:** Barbara asked in entry 42 whether to tick #32's boxes and close it once PR #104 merged, and Ziye agreed and did it herself.
- **Action items (owner):** Ziye: submit HW5 on Canvas (done; see entry 46). Ziye: draft the Sprint 2 plan (done, #105; see entry 44). Barbara: test the app once everything merges, then make an HW5 release for both of us (Ziye made it; see entry 46). Ziye asked Barbara to push the PR #104 migration to the hosted database, which is already an action item in entry 42.
- **Notes:** Completed: Ziye approved and merged PR #104 at 13:12, PR #102 at 13:13, PR #101 at 13:14 and PR #103 at 13:18, the review action item in entries 41 and 42, which closed #23 and #100. On PR #104, Ziye said the `canModifyEntry` check plus the `author_id` filter, and the column-level UPDATE grant, are exactly right. Ziye looked at commit `dfc2b02` on PR #93, the action item in entry 41, and found it all good. Ziye ticked all of #32's boxes and closed it at 13:23. Barbara replied at 13:32. Blockers: none reported.

### 44 · 2026-12-04 · Sprint planning

- **Time (ET):** 14:56
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's Sprint 2 planning note in PR #105 (#30): the start date; who owns which issue; #81 as committed work and its proposed scope; the bonus items as stretch; the writer/reviewer PR for #38; the order of work.
- **Decisions made:** Ziye proposed the following in PR #105, and Barbara agreed by approving it on Dec 4 at 15:37. Sprint 2 starts on Dec 5 instead of Dec 7, so the standups and work from then on count toward Sprint 2; #19 is not affected, since each of us already has more than three Sprint 1 standups. Owners follow the GitHub assignees: Ziye #33, #34, #81 and #39; Barbara #38 and #42; both #40, #43, #44, #45 and #30. #81 is committed work, not stretch, and its scope goes into the PRD in a small PR of its own before any code. The bonus items are stretch, which changes the commitment in entry 11: anything not started by Dec 13 is cut, with a note on the issue; #46 is Ziye's, #47 is Barbara's, #48 is whoever has room, and #48 is the first to cut. Order of work: the planning note and #39; #33 and #34 in parallel worktrees while #81's scope is agreed and added to the PRD; #81; #43 polish and the walk-through on production, where stretch items start if we are on track (#48 has to merge before the feature freeze, and #46 and #47 can carry on after it); feature freeze; video, blog post and reflections; retrospective, export, showcase form and submission.
- **Action items (owner):** Barbara: review PR #105 and Ziye's proposed scope on #81 (done; see Notes). Barbara: pick one of Ziye's PRs for the writer/reviewer review (#38). Ziye: update the note once the start date is agreed (done; see entry 46). Ziye: open the PRD PR for #81 before any code (done, #108; see entry 47).
- **Notes:** Completed: PR #105 opened by Ziye (https://github.com/blouyakis/on-track/pull/105). Ziye proposed a scope for #81 on the issue (https://github.com/blouyakis/on-track/issues/81#issuecomment-7422122338): a soft remove with a `removed_at` column, a removed contributor can rejoin only with the current code, and their hours still count, marked as removed; Barbara reviewed it on the issue at 15:37 (https://github.com/blouyakis/on-track/issues/81#issuecomment-7423584116). Sprint 1 is almost wrapped up: the retrospective is merged, and what is left is the OnTrack export and the HW5 submissions, all due Dec 6. Barbara approved PR #105 on Dec 4 at 15:37.

### 45 · 2026-12-04 · Review

- **Time (ET):** 15:12
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's PR #106 for #39, the coverage threshold; a 95% threshold for `src/lib/`, beyond what #39 asks for; the coverage figure in the README; one new test for the last uncovered line in `src/lib/`.
- **Decisions made:** Ziye proposed adding a 95% threshold for `src/lib/` to the 70% overall that #39 asks for, to back up the "close to 100%" target in CLAUDE.md, and Barbara agreed by approving PR #106 on Dec 4 at 15:35.
- **Action items (owner):** Barbara: review PR #106 (done; see Decisions). Barbara's review of PR #105 is already an action item in entry 44.
- **Notes:** Completed: PR #106 opened by Ziye (https://github.com/blouyakis/on-track/pull/106): `npm run test:coverage`, which CI's test job already runs, now fails below 70% overall; the README gives the coverage figure (96.66% of lines, 663 tests, as of Dec 4); one new test covers the last uncovered line in `src/lib/`, so every file there is at 100%.

### 46 · 2026-12-05 · Standup

- **Time (ET):** 21:47
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: HW5 submitted on Canvas; the `hw5-submission` release; PR #105 and PR #106 merged, with Barbara's comments added and the feature freeze set; next, the PRD PR for #81, the Sprint 1 wrap-up, then #33 and #34.
- **Decisions made:** None; informational. Barbara's agreement to the Sprint 2 plan and to PR #106 is already recorded in entries 44 and 45.
- **Action items (owner):** Ziye: add Barbara's two points from her #81 review and open the PRD PR (done, #108; see entry 47). Ziye: finish her part of the Sprint 1 wrap-up for Dec 6. Ziye's work on #33 and #34 in parallel is already an action item in entry 35.
- **Notes:** Completed: Ziye submitted HW5 on Canvas, the action item in entry 43, and #90 closed at 21:44. Ziye made the `hw5-submission` release with a section for each of us (https://github.com/blouyakis/on-track/releases/tag/hw5-submission), published at 21:26, so Barbara can use the same link; this covers Barbara's release action item in entry 43. Ziye merged PR #106 at 21:24 and PR #105 at 21:25, which closed #39. Ziye added both of Barbara's comments to the Sprint 2 planning note and set the feature freeze to Dec 11. Blockers: none reported.

### 47 · 2026-12-05 · Review

- **Time (ET):** 22:10
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's review of PR #108, the #81 scope in the PRD; the Roles table in the PRD; two questions from the AI review on #81; the PR #104 migration on the hosted database; Barbara's HW5 submission.
- **Decisions made:** None; informational. The #81 scope was agreed on the issue (see Notes).
- **Action items (owner):** Ziye: merge PR #108 when ready. Ziye: add replacing the invite code and removing a Contributor to the Overseer's row in the PRD's Roles table, in PR #108 or a small follow-up. Both: decide on #81, before Ziye writes the tests, whether a removed Contributor still shows their planned hours on the dashboard, and whether their entries stop being marked "removed" when they rejoin.
- **Notes:** Completed: Barbara approved PR #108 (https://github.com/blouyakis/on-track/pull/108) at 22:06, which closes #107 and is part of #81; its text matches the scope agreed on #81, including the line about replacing the code. Both of her notes on it are non-blocking. Barbara proposed deciding the two AI-review questions on #81 and keeping them out of the PRD; still open. Barbara had already pushed the PR #104 migration to the hosted database, the action item in entries 42 and 43, so edit and delete have the schema they need in production. Barbara submitted HW5 on Canvas, the action item in entry 41, and #99 closed at 22:12.

### 48 · 2026-12-06 · Standup

- **Time (ET):** 03:00
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #108 and PR #109 merged; her answers to the two open questions on #81; her OnTrack back-fill; the new issue #112 (the project log and the reports read at most 1000 entries); PR #110 (#34) and PR #111 (#33) ready for review, each with a "Decisions for Barbara" section; next, Barbara's reviews, a small docs PR for #112, then #81.
- **Decisions made:** None; informational. Ziye's proposals (leave #112 as a known limitation, leave teammates' read access to planned hours as it is, keep the README change in PR #111, and her two #81 answers) were agreed in Barbara's reviews; see entry 49.
- **Action items (owner):** Barbara: review PR #110 and PR #111 and answer the decisions in them (done; see entry 49). Barbara: push the PR #111 migration to the hosted database after it merges (done; see entry 49). Ziye: address the reviews on PR #110 and PR #111. Ziye: open the docs PR that lists #112 under "Known issues" in the README once both merge. Ziye: then #81.
- **Notes:** Completed: Ziye merged PR #108 (the #81 scope in the PRD) with Barbara's Roles table line added, which closed #107. Ziye reviewed and merged PR #109 (entries 42 to 47). Ziye answered the two open #81 questions on the issue (https://github.com/blouyakis/on-track/issues/81): a removed Contributor's planned hours still show on the dashboard, marked as removed; rejoining clears the mark and brings their planned hours back; while removed, their planned hours cannot be changed. Ziye back-filled her OnTrack entries: 44 entries, 36.75 hours, from Nov 18 to Dec 5, in the same format as Barbara's. Ziye opened #112 (https://github.com/blouyakis/on-track/issues/112). Ziye opened PR #110 (https://github.com/blouyakis/on-track/pull/110) and PR #111 (https://github.com/blouyakis/on-track/pull/111), built in parallel worktrees. Blockers: none reported.

### 49 · 2026-12-06 · Review

- **Time (ET):** 16:56 to 17:03, then the migration
- **Format:** Async (GitHub)
- **Topics discussed:** Barbara's C.L.E.A.R. reviews of PR #111 (the overseer dashboard, #33) and PR #110 (the PDF reports, #34); the "Decisions for Barbara" in both; Ziye's #81 answers; merging both PRs; the `set_planned_hours` migration on the hosted database; a check of both features on production.
- **Decisions made:** Ziye proposed the following in PR #110 and PR #111, and Barbara agreed in her reviews at 16:56. #112 stays a known limitation for this project and is listed under "Known issues" in the README, in a small docs PR after both merge. Teammates keep read access to each other's planned hours through the existing `memberships` policy; the dashboard stays overseer-only, and no issue is opened. The README's "End-to-end tests" change stays in PR #111. Barbara agreed to all three of Ziye's #81 answers (entry 48). Barbara chose PR #111 as the writer/reviewer PR for #38.
- **Action items (owner):** Ziye: open the #112 docs PR. Ziye: start #81, adding a "not removed" condition to `set_planned_hours` and `canSetPlannedHours`. Barbara: save the review session log on #38 and close it.
- **Notes:** Completed: Barbara approved PR #111 (https://github.com/blouyakis/on-track/pull/111) and PR #110 (https://github.com/blouyakis/on-track/pull/110) at 16:56, with no blocking findings; one optional suggestion is a planned-hours column in the summary report. Barbara merged both, PR #110 at 17:03 and PR #111 at 17:03, so she could push the migration right away; both merges were checked first to combine without conflicts, and all eight CI checks passed on `main` (`d0832e4`). #33 and #34 closed. Barbara pushed `20261206063439_set_planned_hours` to the hosted database; the remote migration list matches. Barbara checked production: the overseer dashboard, setting planned hours, both PDF reports, and editing and deleting her own entry all work. Blockers: none.

### 50 · 2026-12-06 · Async update

- **Time (ET):** 17:48
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reply to Ziye's standup (entry 48): her reviews of PR #110 and PR #111, merging both and pushing the migration, the check on production, her answers to the "Decisions for Barbara" and to #81; two suggestions for the reports; the Sprint 1 wrap-up.
- **Decisions made:** None new; the decisions in the reviews are recorded in entry 49. Barbara proposed two changes to the reports, still to be agreed: move the Reports section from the end of the project page to the top of the log, so a report can be downloaded without scrolling past every entry; and make the PDF look more professional, with a border, a different font, more spacing, adjusted text sizes and a logo (OnTrack has no logo yet). Neither is in #43 or the PRD.
- **Action items (owner):** Ziye: say whether the two report changes go under #43 or into an issue of their own. Ziye: add her notes to the Sprint 1 retrospective. Barbara: save the OnTrack export using the PDF reports, and close #19 with a placeholder for Ziye's notes.
- **Notes:** Completed: Barbara told Ziye she merged PR #110 and PR #111 herself so she could push the `set_planned_hours` migration to the hosted database right away (entry 49). Blockers: none.

### 51 · 2026-12-06 · Standup

- **Time (ET):** 19:57
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: the reviews and merges of PR #110 and PR #111, the migration and the check on production; her answers to Ziye's decisions; her last OnTrack entries and the totals; the Sprint 1 wrap-up in PR #113; the #38 evidence in PR #114; the board; next, Ziye's reviews and answers, then Barbara's reviews of #112 and #81 and the blog post (#42).
- **Decisions made:** None; informational. The decisions are recorded in entry 49, and the two report proposals in entry 50.
- **Action items (owner):** Ziye: review PR #113 and PR #114, and check that entry 48 and her Dec 6 standup file describe her message correctly. Ziye: add her notes to the Sprint 1 retrospective and say whether she agrees with change 10 (a skill that pushes the branch and opens the PR). Ziye: say whether the two report changes go under #43 or a new issue (entry 50). Barbara: review Ziye's #112 docs PR and #81, and push #81's migration after it merges. Barbara: start the blog post (#42).
- **Notes:** Completed: Barbara reviewed, approved and merged PR #110 and PR #111 and pushed the `set_planned_hours` migration (entry 49). Production checked: the dashboard, setting planned hours, both PDFs, and editing and deleting her own entry work. Barbara entered her last five OnTrack entries: 51 entries and 48.75 h for Barbara, 44 and 36.75 h for Ziye, 95 entries and 85.5 h in all. Barbara closed #19; the finished retrospective, the OnTrack export and entries 48 to 50 are in PR #113 (https://github.com/blouyakis/on-track/pull/113). PR #114 (https://github.com/blouyakis/on-track/pull/114) has the writer/reviewer evidence for PR #111 and closes #38. On the board, #33 and #34 are Done and #112 is in Backlog under Sprint 2. Blockers: none.

### 52 · 2026-12-07 · Standup

- **Time (ET):** 14:18
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: her reviews of PR #113 and PR #114; her two commits on PR #113; next, the Sprint 2 features.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: check Ziye's two commits on PR #113 and merge it if they look good (done; see Notes). Ziye: keep working on the Sprint 2 features.
- **Notes:** Completed: Ziye reviewed and approved PR #113 (https://github.com/blouyakis/on-track/pull/113) and PR #114 (https://github.com/blouyakis/on-track/pull/114), action items from entry 51. Ziye merged PR #114 on Dec 7 at 14:02 ET, which closes #38. Ziye pushed two commits to PR #113: the Sprint 1 test count in the retrospective corrected to 847, and her notes added to the retrospective (Playwright MCP, worktrees sharing the local database, and an idea for Sprint 2). Barbara merged PR #113 on Dec 7 at 23:21 ET. Blockers: none reported.

### 53 · 2026-12-07 · Planning

- **Time (ET):** 14:28
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's Sprint 2 order: #112, #81 and #115 first, then #46 and #48, then UI polish (#43); her request to add fast-check as a dev dependency for the property-based tests (#46), used only in tests and not shipped in the app; her proposal for #48, which goes into the PRD in a small PR of its own first, like PR #108: a project digest, where any member of a project, the overseer or a contributor, clicks a button and gets a short summary of the project's recent entries (who worked on what, and how the hours compare to the plan), built only from entries that member can already read, using Claude Haiku 5.5, with at most 2 runs per member per project per day, counted on the server.
- **Decisions made:** None in this message. Barbara agreed to both proposals on Dec 8; see entry 55.
- **Action items (owner):** Ziye: #112, #81 and #115, then #46 and #48, then #43. Barbara: answer the fast-check and digest questions (done; see entry 55).
- **Notes:** None.

### 54 · 2026-12-07 · Standup

- **Time (ET):** 16:17
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #113 and PR #114 reviewed; four Sprint 2 PRs opened for review (PR #117, PR #119, PR #118, PR #121); the merge order, since they touch the same files; next, fixes from Barbara's reviews, then #46 and #48, then #43.
- **Decisions made:** None; informational. Barbara agreed to the merge order on Dec 8; see entry 55.
- **Action items (owner):** Barbara: review PR #117, PR #119, PR #118 and PR #121 (done; see entry 55). Ziye: fix anything from Barbara's reviews. Ziye: start #46 and #48 once the fast-check and digest questions (entry 53) are settled. Ziye: then UI polish (#43).
- **Notes:** Completed: Ziye's reviews of PR #113 and PR #114 (entry 52). Ziye opened four PRs: PR #117 (https://github.com/blouyakis/on-track/pull/117, #112), a README note for the 1000-entry limit, docs only; PR #119 (https://github.com/blouyakis/on-track/pull/119, #81), replacing the invite code and removing a Contributor, with a migration that changes `private.project_role()`, so it had the security reviewer and an extra independent review, and the findings are fixed; PR #118 (https://github.com/blouyakis/on-track/pull/118, #115), the Reports section moved to the top, a polished PDF layout, and Planned and Diff. columns in the summary report (Barbara's idea from PR #110); PR #121 (https://github.com/blouyakis/on-track/pull/121, #120), the OnTrack logo in the app, the favicon and both PDFs. Ziye proposed this merge order: PR #117 at any time; PR #119, then its migration pushed to the hosted database; PR #118 and then PR #121, each after merging `main` in. Ziye offered to change the logo if Barbara wants a different one. Blockers: none.

### 55 · 2026-12-08 · Review

- **Time (ET):** 15:54–16:09
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reviews of PR #119, PR #118 and PR #121; the merge order; when to push the PR #119 migration to the hosted database; her answers to Ziye's #46 and #48 questions (entry 53); her check of Ziye's new commits on PR #118 and PR #119; whether PR #119 is final before its migration is pushed.
- **Decisions made:** Ziye proposed the merge order in entry 54, and Barbara agreed: PR #119, then PR #118, then PR #121. Ziye asked to add fast-check as a dev dependency for #46, and Barbara agreed. Ziye proposed the project digest for #48 (entry 53), and Barbara agreed as proposed: Claude Haiku 5.5, at most 2 runs per member per project per day, counted on the server, and only from entries that member can already read; it goes into the PRD first, in its own PR like PR #108. Ziye offered to change the logo, and Barbara chose to keep it. Ziye proposed leaving a database test for the `memberships` read in PR #118 to a follow-up issue, and Barbara agreed.
- **Action items (owner):** Ziye: merge `main` into PR #119, keeping the new 1000-entry section of `README.md` and dropping the old #81 known-issue section. Ziye: say whether PR #119 is final. Barbara: once Ziye confirms, push the PR #119 migration to the hosted database (dry run first) and tell Ziye when it is live. Ziye: merge PR #119 only after Barbara confirms. Ziye: then merge `main` into PR #118, keep `removed` in the `reportMembers` mapping at the top of the page so the PDFs keep the "(removed)" label, re-run the report tests, and merge it. Ziye: then merge `main` into PR #121, render one more PDF to check that the 26 pt logo lines up with the new 22 pt title, and merge it last. Ziye: open the PRD PR for #48.
- **Notes:** Completed: Barbara reviewed and approved all four Sprint 2 PRs; the full comments are on each PR. Ziye merged PR #117 on Dec 8 at 15:12 ET, and #112 is closed. Barbara found Ziye's 847 fix and retrospective notes on PR #113 good (entry 52). Barbara asked Ziye to ping her right before merging PR #119 instead of after, because once PR #119 is on `main`, production reads `memberships.removed_at` and pages fail until the migration is pushed; the migration works with the current `main`, so pushing it first leaves no gap. Ziye's reply is not in this thread; still open. At 16:09 Barbara checked Ziye's new commits. On PR #119: the revoke and grant lines repeated after each create or replace in the migration, and a new e2e test for remove, rejoin and replacing the code, both optional suggestions from her review; Barbara re-ran all 135 database tests locally against the updated migration, and they pass, including the case that failed for her before. On PR #118: the security-reviewer sub-agent re-run on `9fb0337..ece44cc`, which Barbara asked for because the `memberships` read for planned hours came after the last run; the "Diff. (range)" rename; and a non-member test. Blockers: the PR #119 merge waits on Ziye's answer and the migration push.

### 56 · 2026-12-08 · Planning

- **Time (ET):** 16:17–17:04
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's answer to whether PR #119 is final; her plan for merging PR #119, PR #118 and PR #121; the PR #119 migration pushed to the hosted database.
- **Decisions made:** Barbara proposed in entry 55 to push the PR #119 migration before the merge, with Ziye merging only after Barbara confirms, and Ziye agreed. Ziye confirmed that PR #119 is final and that she will not change its migration file again.
- **Action items (owner):** Barbara: push the PR #119 migration and tell Ziye (done; see Notes). Ziye: merge PR #119. Ziye's steps for PR #118 and PR #121 after it are already action items in entry 55. Ziye's work on #46 and #48 is already an action item in entries 54 and 55; for #48 she will open a PRD issue as well as the PR, like #107 and PR #108.
- **Notes:** Completed: Barbara pushed the PR #119 migration to the hosted database after a dry run, `migration list --remote` shows it, and at 17:04 she told Ziye to merge. This answers the question left open in entry 55. PR #119 was still open when this entry was written. Blockers: none.

### 57 · 2026-12-08 · Async update

- **Time (ET):** 18:32
- **Format:** Async (Slack)
- **Topics discussed:** PR #123, the `/open-pr` skill from #116 (Sprint 1 retrospective change 10), ready for Ziye's review; Barbara's board cleanup; her ticks on Ziye's issues; her CLAUDE.md update for Sprint 2 (#40).
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: review PR #123, after her merges of PR #119, PR #118 and PR #121. Barbara: open the PR for #40 with `/open-pr` once PR #119 and PR #123 merge. Ziye: then review the #40 PR.
- **Notes:** Completed: PR #123 opened by Barbara (https://github.com/blouyakis/on-track/pull/123) for #116. `/open-pr` checks the branch name, accepting both `feature/` and `feat/`, and runs the four checks; it drafts the description with exactly one `Closes #N`, "Adds a migration" and the AI disclosure; it waits for approval before it pushes and opens the PR, then checks the closing reference with GraphQL and moves the card to In Review; `/open-pr draft` opens a draft. Its first real run opened PR #123 itself, and the session log is `docs/skills/open-pr/first-run-session.txt`. It touches only `.claude/skills/` and `docs/`, so the security reviewer was not needed. Board: #81, #115 and #120 moved to In Review while their PRs wait; #112 closed as "not planned" instead of "completed", since it stays a known issue. Barbara ticked the acceptance-criteria boxes on Ziye's #33, #34, #39 and #107 after checking each against the merged code, and asked whether that is OK; still open. #40: Barbara updated CLAUDE.md for Sprint 2, with new Skills, MCP servers and Memory sections, plus pdfmake, the pgTAP database tests, the enforced coverage numbers, the migration rule, and how removed members work from PR #119.

### 58 · 2026-12-08 · Standup

- **Time (ET):** 19:35
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup: her C.L.E.A.R. reviews of PR #117, PR #118, PR #119 and PR #121; the PR #119 migration; log entries 52 to 55 in draft PR #122; the CLAUDE.md update (#40); the `/open-pr` skill (#116) in PR #123; the blog post draft (#42) in PR #124; next, the steps after PR #119 merges, #40, the blog and Ziye's #46 and #48 PRs; three blog questions for Ziye.
- **Decisions made:** None; informational. The review decisions are recorded in entry 55, and the migration timing in entry 56.
- **Action items (owner):** Barbara: after PR #119 merges, move the deploy folder back to `main`, check production as both roles, tick #81's boxes, and re-review PR #118, then PR #121. Barbara: edit the blog draft and draw the setup diagram, ready for Ziye's edits by Dec 12. Barbara: review Ziye's #46 and #48 PRs when they open. Barbara: mark PR #122 ready. Ziye: review PR #122 once it is ready. Ziye: answer the blog questions: whether she rewrites section 7 (worktrees and the Playwright MCP) or edits Barbara's draft of it; one dev.to account with both names, or one each; and whether the post mentions #48; they are also in `docs/blog/outline.md`. Opening the #40 PR and Ziye's review of PR #123 are already action items in entry 57.
- **Notes:** Completed: Barbara reviewed and approved PR #117, PR #118, PR #119 and PR #121 with C.L.E.A.R. (entry 55), and PR #117 is merged. On PR #118 she flagged that the security reviewer had not covered the planned-hours commits, and Ziye re-ran it (addendum 2); on PR #119 she ran all 135 database tests locally and suggested restating the grants after each create or replace, which Ziye added in `468d7e5`. The PR #119 migration was pushed before the merge (entry 56). PR #122 (https://github.com/blouyakis/on-track/pull/122), a draft, has log entries 52 to 55 and Ziye's Dec 7 standups, plus the matching OnTrack entries, and the board is updated. #40: 7 commits on `docs/40-claude-md-memory`, not pushed yet: the Skills, MCP servers and Memory sections; pdfmake, pgTAP and the local Supabase commands; the coverage thresholds and database tests; removed members and migration timing; and auto-memory evidence in `docs/memory/`. #116: `/open-pr` built and used to open its own PR, PR #123 (entry 57). #42: the outline and a full draft of the blog post (about 1,800 words), fact-checked against the repo and the PRs, in draft PR #124 (https://github.com/blouyakis/on-track/pull/124). Blockers: none.

### 59 · 2026-12-08 · Async update

- **Time (ET):** 19:55
- **Format:** Async (Slack)
- **Topics discussed:** PR #122 ready for review, now with entries 56 to 58 and their OnTrack entries; Barbara's request that Ziye check that entries 52 to 54 and 56 describe her side correctly; where Ziye can edit the blog post.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: check entries 52 to 54 and 56 (done; see entry 62). Ziye: edit the blog draft directly on the PR #124 branch: the draft is `docs/blog/post.md`, and the outline with the questions is `docs/blog/outline.md` (done for section 7; see entry 61). Ziye's review of PR #122 is already an action item in entry 58.
- **Notes:** Completed: Barbara marked PR #122 (https://github.com/blouyakis/on-track/pull/122) ready for review on Dec 8 at 19:52 ET. Since her standup (entry 58), it also has entries 56 to 58: Ziye's PR #119 confirmation and Barbara's migration push, her PR #123 update, and her standup; the OnTrack entries for them are in. Ziye approved PR #122 on Dec 8 at 20:47 ET. Blockers: none.

### 60 · 2026-12-08 · Review

- **Time (ET):** 22:35
- **Format:** Async (Slack)
- **Topics discussed:** Barbara merged PR #122 and PR #123; her re-review of PR #118 after Ziye merged `main` into it; the "Diff. (range)" change, the security-reviewer re-run and the `removed` flag; her next reviews and the production check.
- **Decisions made:** None; informational. The steps for PR #118 are recorded in entry 55.
- **Action items (owner):** Ziye: merge PR #118 (done; see entry 61). Barbara: review PR #126 and PR #128 on Dec 9. Barbara's production check after PR #119 is already an action item in entry 58.
- **Notes:** Completed: Barbara merged PR #122 (log entries 52 to 58) and PR #123 (https://github.com/blouyakis/on-track/pull/123, `/open-pr`, #116) on Dec 8 at 22:32 ET, after Ziye approved both at 20:47 and 20:48 ET. Barbara re-reviewed PR #118 (https://github.com/blouyakis/on-track/pull/118) after Ziye's merge of `main` and approved it at 22:33 ET. She noted the "Diff. (range)" change, the security-reviewer re-run and `removed` kept in the `reportMembers` mapping, all from her review in entry 55. Blockers: none.

### 61 · 2026-12-09 · Standup

- **Time (ET):** 00:40
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: PR #119 and PR #118 merged; `main` merged into PR #121 and the logo moved; three new PRs (PR #126, PR #127, PR #128); her edit of blog section 7; the PRs ready for Barbara's review; next, #48 once PR #126 merges, then #43.
- **Decisions made:** None; informational. Ziye's answers to Barbara's questions are in entry 62.
- **Action items (owner):** Barbara: review PR #126 first, since #48 cannot start until it merges and #48 has to be in before the freeze. Barbara: review PR #128 and merge it before PR #127, then review PR #127. Barbara: take a quick look at the new screenshots on PR #121 before Ziye merges it. Barbara: pull the blog branch before editing again. Ziye: #48, the project digest, as soon as PR #126 merges; then start on #43.
- **Notes:** Completed: Ziye merged PR #119 (https://github.com/blouyakis/on-track/pull/119, #81) on Dec 8 at 20:41 ET, after Barbara's migration push (entry 56), and PR #118 (#115) at 23:58 ET, after Barbara's re-review (entry 60). Ziye merged `main` into PR #121 (https://github.com/blouyakis/on-track/pull/121, #120), re-rendered both PDFs, and moved the logo down 2 pt so it lines up with the new 22 pt title; the new screenshots are in the PR description. Ziye opened three PRs: PR #126 (https://github.com/blouyakis/on-track/pull/126), which adds the project digest for #48 to the PRD: a member clicks a button, Claude Haiku summarizes the last 7 days of entries and compares each member's logged hours with the plan, at most 2 runs per member per project per day; PR #128 (https://github.com/blouyakis/on-track/pull/128, part of #40), one line in CLAUDE.md on when to write a property test; and PR #127 (https://github.com/blouyakis/on-track/pull/127, #46), three fast-check property-test files for rules in `src/lib/` that must hold for every input, such as the summary sums and the planned-hours range, with the tests checked to fail when a rule is broken on purpose. Ziye edited section 7 of the blog draft and pushed it to the PR #124 branch (`d88dfc2`). Blockers: none.

### 62 · 2026-12-09 · Planning

- **Time (ET):** 00:40
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's answers to Barbara's questions: the acceptance-criteria ticks on #33, #34, #39 and #107, and closing #112 as "not planned" (entry 57); her check of entries 52 to 54 and 56 (entry 59); the blog questions (entry 58, and the "Questions for Ziye" in `docs/blog/outline.md`). Ziye asked Barbara to keep the property-test line from PR #128 in CLAUDE.md when she opens the #40 PR, if PR #128 merges first; still open.
- **Decisions made:** Barbara asked in entry 57 whether ticking the boxes on Ziye's #33, #34, #39 and #107 is OK, and Ziye agreed; Ziye also agreed with closing #112 as "not planned". Ziye confirmed that entries 52 to 54 and 56 describe her side correctly. On Barbara's blog questions (entry 58 and `docs/blog/outline.md`): Ziye edited Barbara's draft of section 7 instead of rewriting it; section 7 names Orca, which Barbara asked in the outline's "Questions for Ziye"; the post uses one dev.to account, Barbara's, with both names; and #48 stays out of the post for now.
- **Action items (owner):** Barbara: keep the PR #128 line in CLAUDE.md when opening the #40 PR, if PR #128 merges first. Barbara: mark PR #124 ready for review. Ziye: then review the whole post. Ziye: add a short part about #48 to the post once #48 merges.
- **Notes:** Section 7 now names Orca and covers how Ziye used a coordinator session to run several worktrees at once (`d88dfc2`, entry 61). Since it describes the coordinator as something the team did, Ziye also took the coordinator out of the post's "What we would change"; Barbara has not replied to that edit yet. Blockers: none.

### 63 · 2026-12-09 · Review

- **Time (ET):** 16:25
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reviews of PR #121, PR #126, PR #127, PR #128 and PR #130; the PDF report header (#131); her check of entries 59, 60 and 62.
- **Decisions made:** Ziye asked in entry 62 that the property-test line from PR #128 stay in CLAUDE.md when the #40 PR opens, and Barbara agreed. Barbara proposed that the PDF reports match the app header, with the logo and "OnTrack" on top and the report name beside the project name below, and that the font be chosen together; still open.
- **Action items (owner):** Ziye: tick the CLAUDE.md box on PR #127, then merge PR #127, PR #121 and PR #130 (merged on Dec 9). Both: choose the font for #131.
- **Notes:** Completed: Barbara approved all five PRs on Dec 9 at 16:10 ET and merged PR #128 (https://github.com/blouyakis/on-track/pull/128) and PR #126 (https://github.com/blouyakis/on-track/pull/126) at 16:24 ET, so #48 could start. She confirmed that entries 59, 60 and 62 describe her side correctly, and opened #131 (https://github.com/blouyakis/on-track/issues/131) so the header change would not hold up PR #121. Ziye merged PR #130, PR #127 and PR #121 at 21:45 to 21:47 ET. Blockers: none.

### 64 · 2026-12-09 · Planning

- **Time (ET):** 22:52 to 22:56
- **Format:** Async (Slack)
- **Topics discussed:** the two blog images from our own OnTrack project, the overseer dashboard and the summary report; finishing our entries first; planned hours; showing the hours split.
- **Decisions made:** Barbara proposed finishing all OnTrack entries by Dec 13 so the hours split is accurate, with Ziye then taking the dashboard screenshot with the emails covered, and Ziye agreed. Ziye also agreed to the post showing the hours split.
- **Action items (owner):** Both: finish adding OnTrack entries by Dec 13. Ziye: set planned hours for both, then take the dashboard screenshot. Barbara: download the summary report after that, for publishing on Dec 14. Ziye: review PR #133.
- **Notes:** Ziye asked whether the planned hours can be an estimate; answered in entry 66. Blockers: none.

### 65 · 2026-12-09 · Planning

- **Time (ET):** 22:53 to 23:00
- **Format:** Async (Slack)
- **Topics discussed:** testing the project digest (#48, PR #132) on Vercel: the Agent SDK's program is about 405 MB and the normal function limit is 250 MB; the Large functions beta; the Preview settings; the migration; a fallback if it fails.
- **Decisions made:** Ziye proposed testing Large functions on PR #132's preview, with the settings on Preview only, and Barbara agreed. Barbara proposed pushing the migration before the test, since Get digest needs it, with no more edits to that file, and Ziye agreed.
- **Action items (owner):** Barbara: push the migration, set the Preview variables, redeploy and try Get digest (done; see entry 66). Ziye: if it fails, ask the professor about using the Messages API (not needed; see entry 66).
- **Notes:** The program is built in only when `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` is set, so Production deploys as usual without it. The digest has its own route, so only that function is large. An earlier preview listed the function at 199 MB; Ziye was not sure whether that was the compressed size. Blockers: none.

### 66 · 2026-12-10 · Async update

- **Time (ET):** 00:08
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's test of the project digest on PR #132's preview; a build setting to avoid; the digest's "open" action items; planned hours.
- **Decisions made:** Ziye asked in entry 64 whether planned hours can be an estimate, and Barbara agreed, leaving the numbers to Ziye. Barbara suggested changing the digest's "open" action items to "Action items logged this week"; still open.
- **Action items (owner):** Ziye: choose the planned hours for both; setting them is already an action item in entry 64. Ziye: leave `VERCEL_ANALYZE_BUILD_OUTPUT` unset, and mark PR #132 ready. Barbara: review PR #132, and add the Production variables before it merges.
- **Notes:** Completed: Get digest works on PR #132's preview (https://github.com/blouyakis/on-track/pull/132), on Vercel's free plan, so the fallback in entry 65 is not needed. A build with `VERCEL_ANALYZE_BUILD_OUTPUT` on failed with the 250 MB limit error, listing the function at 401 MB uncompressed; the build worked once it was removed. Blockers: none.

### 67 · 2026-12-10 · Standup

- **Time (ET):** 00:17
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup for Dec 9: reviews and merges, the production check for #81, PR #133, the digest test and the blog; next, reviewing PR #132, log entries, #131 and the blog.
- **Decisions made:** None; informational. The decisions are recorded in entries 64 to 66.
- **Action items (owner):** Barbara: merge PR #133 once Ziye approves it. Barbara: add these log entries and her OnTrack entries. Reviewing PR #132, the #131 font and the blog images are already action items in entries 63, 64 and 66.
- **Notes:** Completed: Barbara's reviews and merges are in entry 63. She checked removing a member, rejoining and replacing the invite code in production, and ticked #81's boxes. She opened PR #133 (https://github.com/blouyakis/on-track/pull/133, #40), the CLAUDE.md update and auto-memory evidence, using `/open-pr` for the second time. The digest migration is live in production, after all 163 database tests passed locally, and the digest test is in entry 66. On the blog (PR #124), she added the setup diagram and an updated outline. Blockers: none; PR #133 waits for Ziye's review, and PR #132 for her to mark it ready.

### 68 · 2026-12-10 · Standup

- **Time (ET):** 03:04
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup for Dec 9: merges, PR #132 ready for review, #46 and #131; next, the blog and her OnTrack entries. Also, her requests before PR #132 merges and three font options for #131.
- **Decisions made:** Barbara suggested in entry 66 that the digest say "Action items logged this week", and Ziye agreed and changed it in PR #132. The #131 font is in entry 69.
- **Action items (owner):** Ziye: add a short part about #48 to the blog (PR #124). Ziye: finish the coding work, then add her OnTrack entries by Dec 13, set the planned hours, export the records and take the dashboard screenshot. Barbara: review PR #132, add the Production variables and set a monthly spending limit on the API key before it merges (done; see entry 69). Barbara: choose a font for #131 (done; see entry 69). Ziye's review of the whole post is already an action item in entry 62.
- **Notes:** Completed: Ziye's merges of PR #130, PR #127 and PR #121 are in entry 63. She ticked the boxes on #46. On PR #132 (https://github.com/blouyakis/on-track/pull/132, #48), she made the wording change, replaced the `VERCEL_ANALYZE_BUILD_OUTPUT` line with a warning not to set it, tested Get digest on the latest preview, and marked the PR ready. She reviewed, approved and merged PR #133 (https://github.com/blouyakis/on-track/pull/133, #40) and PR #134 (https://github.com/blouyakis/on-track/pull/134, log entries 63 to 67). On #131 (https://github.com/blouyakis/on-track/issues/131), she found that the app renders in Arial, which cannot be embedded in the PDFs, and offered Inter in both, Geist in both, or Inter in the PDFs only. Blockers: none.

### 69 · 2026-12-10 · Async update

- **Time (ET):** 19:32
- **Format:** Async (Slack)
- **Topics discussed:** PR #132 merged and the digest working in production; Barbara's review suggestions; the #131 font; what the digest shows is missing from OnTrack. Barbara asked for the font change before the Dec 11 freeze so it is in the blog screenshots, with the PDFs only if time is tight; still open.
- **Decisions made:** Ziye offered three font options for #131 in entry 68, and Barbara chose Inter in both the app and the PDFs.
- **Action items (owner):** Ziye: switch the app to Inter for #131. Ziye: include PR #127 and PR #132 in her OnTrack entries. Ziye: correct the README's privacy wording in a small follow-up.
- **Notes:** Completed: Barbara approved PR #132 (https://github.com/blouyakis/on-track/pull/132) and merged it on Dec 10 at 19:23 ET, which closed #48, and Get digest works in production. Both Production variables are set, and the API key has a $10 monthly limit. Her review suggestions are non-blocking; the main one is that the README should say that names, emails and links typed into entries do go to Anthropic. Blockers: none.

### 70 · 2026-12-11 · Standup

- **Time (ET):** 04:16
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup: three PRs opened before the freeze, PR #139 (#131), PR #138 (#136) and PR #140 (#137), ready for Barbara's review; next, her OnTrack entries and the digest part of the blog.
- **Decisions made:** None; informational. Barbara's Production variables and spending limit are recorded in entry 69.
- **Action items (owner):** Barbara: review PR #139, PR #138 and PR #140. Ziye: update her OnTrack entries; including PR #127 and PR #132 is already an action item in entry 69. Ziye: add a short part about #48 to the blog, already an action item in entry 68 (done; see entry 71).
- **Notes:** Completed: Ziye opened three PRs on Dec 11 between 00:28 and 00:44 ET, with CI passing on all three; they cover entry 69's action items on Inter and the README wording. PR #139 (https://github.com/blouyakis/on-track/pull/139, #131) switches the app to Inter like the PDFs, removing Geist and the leftover Arial rule; both PDF reports now start with the logo and "OnTrack" on one line, then the report name beside the project name, with the logo centered on "OnTrack"; screenshots are in the PR. PR #138 (https://github.com/blouyakis/on-track/pull/138, #136) makes the README say plainly what the digest sends to Anthropic, including anything typed into an entry, and describes the current Preview and Production state. PR #140 (https://github.com/blouyakis/on-track/pull/140, #137) gives the digest random aliases, so a "Member 2" typed into an entry is never turned into a real name; it also renames the property test and reads entry text only for the last 7 days, and Ziye checked it with the real model on the Preview. Blockers: none.

### 71 · 2026-12-11 · Async update

- **Time (ET):** 13:18
- **Format:** Async (Slack)
- **Topics discussed:** the project digest section Ziye added to the blog post and its outline (PR #124); her request that Barbara look at it and mark PR #124 ready for review.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: look at the digest section and mark PR #124 ready for review. Ziye's review of the whole post is already an action item in entry 62.
- **Notes:** Completed: Ziye added a section on the project digest (#48) to `docs/blog/post.md` and `docs/blog/outline.md` on the PR #124 branch (https://github.com/blouyakis/on-track/pull/124), which does entry 68's action item. PR #124 is still a draft. Blockers: none.

### 72 · 2026-12-11 · Async update

- **Time (ET):** 13:56–13:57
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's OnTrack entries; the planned hours she set; the overseer dashboard as it is now; when to take the final screenshot for the blog.
- **Decisions made:** None; informational. Barbara's answer on the planned hours is in entry 74.
- **Action items (owner):** Ziye: take the final dashboard screenshot for the blog, with the emails covered, once PR #139 merges (moved to after the UI polish; see entry 73). Barbara: say whether 80 planned hours each is OK (done; see entry 74).
- **Notes:** Completed: Ziye finished her OnTrack entries, including PR #127 and PR #132 (entry 69's action item), and is at 84 entries and 73 hours. She set the planned hours to 80 for each of us, as an estimate (entry 66): we are both close to it, and the remaining work (UI polish, the blog, the video and the reflections) should bring us near it. She shared a screenshot of the dashboard as it is now. Blockers: none.

### 73 · 2026-12-11 · Planning

- **Time (ET):** 15:49–16:28
- **Format:** Async (Slack)
- **Topics discussed:** When to take the blog screenshots; who takes the UI polish (#43, https://github.com/blouyakis/on-track/issues/43); Ziye's UI ideas: the logo's purple as an accent for buttons, links and focus rings; cards with a light border and more spacing for the project list and the log entries; small colored badges for the entry types; on the dashboard, right-aligned numbers, light row dividers, and red when someone is over their planned hours.
- **Decisions made:** Barbara proposed taking the screenshots after the UI polish instead of after PR #139, and Ziye agreed. Who takes #43 is in entry 74.
- **Action items (owner):** Barbara: review Ziye's PRs and send an update (done; see entry 74).
- **Notes:** Ziye offered to take #43, or to leave it to Barbara. Blockers: none.

### 74 · 2026-12-11 · Review

- **Time (ET):** 17:58
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's reviews of PR #138, PR #139, PR #140 and PR #141 and her non-blocking suggestions; the merge order; the planned hours; who takes #43; her review of Ziye's digest section of the blog (PR #124), with a suggested rewrite of its third paragraph.
- **Decisions made:** Ziye proposed 80 planned hours each in entry 72, and Barbara agreed. Ziye offered in entry 73 to take #43 or leave it to Barbara, and Barbara took it, using Ziye's UI ideas. Ziye's answer to the suggestions on PR #138, PR #140 and the blog paragraph is in entry 76.
- **Action items (owner):** Ziye: merge PR #139 first, so the UI polish starts from Inter, then PR #138, PR #140 and PR #141 (done; see entry 76). Ziye: as follow-ups, add "by Barbara on Dec 10, 2026" to the README's Production line (PR #138); add a note on the placeholder date and type passed to `summarizeContributions`, and possibly one README sentence about prompt injection (PR #140); and, in PR #138 or a later docs PR, say that older entries' text is no longer read. Ziye: update the third paragraph of the blog's digest section and the section 8 line in the outline. Barbara: take #43 and tag Ziye on the PR. Both: take the screenshots after #43 merges. Barbara: once PR #140 merges and the paragraph is in, add the AI line and mark PR #124 ready.
- **Notes:** Completed: Barbara approved PR #138 (https://github.com/blouyakis/on-track/pull/138, #136), PR #139 (https://github.com/blouyakis/on-track/pull/139, #131), PR #140 (https://github.com/blouyakis/on-track/pull/140, #137) and PR #141 (https://github.com/blouyakis/on-track/pull/141, log entries 70 and 71), with nothing blocking. She checked the digest section's facts against the code: Haiku 5.5, no tools, no MCP servers, no settings and one turn are all right. Her suggested paragraph drops "Member 1" and "Member 2", which PR #140 replaces with random aliases such as `M-K7Q2PX`, and drops "the model never sees members' email addresses or the entries' links" and "What it never has, it cannot leak", since anything typed into an entry is sent as written, the same point fixed in the README. It tells the alias bug from #137 as a story. Blockers: none.

### 75 · 2026-12-11 · Standup

- **Time (ET):** 20:23
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup for Dec 11: her reviews of four PRs, the blog paragraph, #43 in progress, her reflection (PR #142) and the draft Sprint 2 retrospective (PR #143); next, finishing #43, the production walkthrough, the screenshots and the video, the next log PR and PR #124; what is left for each of us; a question on Stryker (#47).
- **Decisions made:** None; informational. The reviews are recorded in entry 74.
- **Action items (owner):** Barbara: once PR #139 merges, rebase #43 and add the light gray page background, a purple focus outline and purple radio buttons; then run the end-to-end tests and the security reviewer, and open the PR (done; see entry 77). Both: after #43 merges, walk through both roles on production, then take the blog screenshots and record the video. Barbara: open the next log PR, from entry 72, once PR #141 merges, and add her OnTrack entries for Dec 11. Barbara: finish PR #143 on Dec 15 with the final numbers and the OnTrack export. Ziye: review PR #142 (done; see entry 76). Ziye: write her reflection in `docs/reflections/ziye.md`, and add her notes (what went well, what was hard, what she would change) to PR #143, on its branch or sent to Barbara. Both: agree on the retrospective's "what we'd change next time" in PR #143; review the whole blog post and publish it by Dec 14; agree on a split and a day to record the video (#44, https://github.com/blouyakis/on-track/issues/44); submit the showcase form and the Canvas submission by Dec 15. Finishing the OnTrack entries by Dec 13 is already an action item in entry 64, and Ziye's merges, the blog paragraph and the dashboard screenshot are in entries 73 and 74.
- **Notes:** Completed: Barbara's reviews of PR #138 to PR #141 are in entry 74; the security reviewer found nothing on PR #140. She started #43 on a local branch, with Ziye's ideas from entry 73: the logo's purple for buttons and links; every section in a white card with a light border; a header band across the top; a colored badge for each entry type; on the dashboard, right-aligned numbers, light row dividers, and red when someone is over plan, with a note under the table that explains it; new error and not-found pages, placeholder cards while a page loads, dashed boxes for empty states, and better screen-reader marking on the entry form; the template's leftover images removed; checked at desktop and phone widths, in light and dark mode. She opened PR #142 (https://github.com/blouyakis/on-track/pull/142, #45), her reflection in `docs/reflections/barbara.md`, ready for review, and draft PR #143 (https://github.com/blouyakis/on-track/pull/143, #30), the Sprint 2 retrospective, with the numbers as of Dec 11. She asked whether to add Stryker (#47, https://github.com/blouyakis/on-track/issues/47) before the Dec 13 cut-off, offering to take it; answered in entry 76. Blockers: none; #43 waits only on PR #139.

### 76 · 2026-12-11 · Planning

- **Time (ET):** 20:43–21:16
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's merges of PR #139, PR #141, PR #138 and PR #140; her approval of PR #142; her answer on the blog paragraph; recording the video (#44) in separate parts; Stryker (#47); the account page and password reset that Barbara added to the #43 PR after the feature freeze.
- **Decisions made:** Barbara suggested changes to PR #138 and PR #140 and a new third paragraph for the blog's digest section in entry 74, and Ziye agreed. Ziye proposed that we split the video, record our parts separately, and that she edit them together, and Barbara agreed; the split is in entry 78. Barbara asked in entry 75 whether to add Stryker; both were fine either way, and Ziye took #47. Barbara said the #43 PR also adds an account screen and a password reset, despite the feature freeze, and Ziye agreed.
- **Action items (owner):** Ziye: propose a video split from the professor's requirements (done; see entry 78). Ziye: take #47 (PR #145; see entry 79). Barbara: open the #43 PR (done; see entry 77). Barbara: record her part of the video once the split is agreed. Ziye's paragraph update is already an action item in entry 74 (done; see entry 79), and her reflection and retrospective notes in entry 75.
- **Notes:** Completed: Ziye merged PR #139 and PR #141 on Dec 11 at 20:26 ET, then added Barbara's suggestions to PR #140 and PR #138 and merged them at 20:58 and 20:59 ET. She approved PR #142 at 20:34 ET. Blockers: none.

### 77 · 2026-12-11 · Review

- **Time (ET):** 21:46
- **Format:** Async (Slack)
- **Topics discussed:** PR #144 (https://github.com/blouyakis/on-track/pull/144, #43) ready for Ziye's review: what it does for #43; the account page and password reset, which go beyond #43 and the PRD, and whether to split them into their own PR; the security reviewer's runs; the files where Ziye's review matters most; the hosted Supabase settings left for the merge.
- **Decisions made:** None; informational. Whether the account work stays in PR #144 is in entry 79.
- **Action items (owner):** Ziye: review PR #144, especially `src/app/account-actions.ts`, `src/app/auth/reset/route.ts` and the proxy change in `src/utils/supabase/proxy.ts`, and say whether the account work should be its own PR (approved; see entry 79). Barbara: at the merge, turn on "require current password" and set the minimum password length to 8 on the hosted Supabase project. Barbara: after the merge, walk through both roles on production and take the new screenshots.
- **Notes:** Completed: Barbara opened PR #144 on Dec 11 at 21:36 ET. For #43: every page sits in a framed panel with a menu (Your projects, Account); project pages have a "← Your projects" button and tabs for Project log and, for the overseer, Dashboard; cards and the logo's purple throughout, and a colored badge for each entry type; right-aligned dashboard numbers, with an over-plan difference in red; purple focus outlines, and invalid fields marked; new error, not-found and loading states. Beyond #43, about 40% of the diff: an Account page for changing your password, which asks for the current one, and "Forgot password?" on sign-in, with a reset email. The proxy change fixes a sign-in loop that happened when a session had been ended elsewhere. The security reviewer ran three times with no blocking findings, the suggestions from the first two runs are fixed, and the reports are in the PR comments. CI was green before her last push. The reset redirect URL is already added on the hosted project, and reset links work only on production, not on previews, on purpose. Blockers: none.

### 78 · 2026-12-11 · Planning

- **Time (ET):** 23:47
- **Format:** Async (Slack)
- **Topics discussed:** The final demo video (#44): the professor's requirements (pre-recorded, about 8–10 minutes, no Q&A, due finals week with no extensions; must cover Problem Statement, Architecture, Live Demo and AI Workflow; peer-graded on Clarity, Technical Depth, Demo Quality and AI Workflow); Ziye's proposed order, Problem → Demo → Architecture → AI Workflow, which she asked the professor about; her proposed split into two parts of about 4 minutes each.
- **Decisions made:** None; informational. Recording separately, with Ziye editing, is recorded in entry 76. Ziye proposed the order and the split and asked Barbara to pick a part first; still open.
- **Action items (owner):** Barbara: pick part A or B, or suggest another split. Ziye: tell Barbara the professor's answer on the order; if he says no, keep his order and cut the parts together in it. Both: record our own part, with our face on camera. Ziye: edit the parts together.
- **Notes:** Part A, Problem and Live Demo: introduce yourself and the project in one line; what the problem is, who has it (Mom Test findings) and why it matters; a demo through a user story, with real data on the deployed app. Part B, Architecture and AI Workflow: introduce yourself; a Mermaid diagram of the tech stack, the key decisions and where AI fits; a complex feature Claude Code built and a bug AI helped fix; CLAUDE.md and how it evolved; the skills, hooks, agents and plugins we used; the CI/CD pipeline passing. Blockers: none.

### 79 · 2026-12-11 · Standup

- **Time (ET):** 23:51
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup for Dec 11: merges, reviews, the blog paragraph, the video plan, and PR #145 for Stryker (#47); next, her reflection, her retrospective notes, the blog review and the video; what she asks of Barbara.
- **Decisions made:** Barbara offered in entry 77 to split the account page and password reset into their own PR; Ziye reviewed and approved PR #144 with them included, so it stays one PR.
- **Action items (owner):** Barbara: review PR #145 (https://github.com/blouyakis/on-track/pull/145, #47). Barbara: merge PR #142 and PR #144 (PR #142 done; see Notes). Ziye: record her part of the video and edit both parts together, already action items in entry 78. Barbara's AI line and PR #124, and her part of the video, are already action items in entries 74 and 78; Ziye's reflection, retrospective notes and blog review are in entries 75 and 62.
- **Notes:** Completed: Ziye's merges of PR #139, PR #141, PR #138 and PR #140, and her approval of PR #142, are in entry 76. She reviewed and approved PR #144 on Dec 11 at 23:03 ET. She updated the blog's digest paragraph with Barbara's version and fixed the section 8 line in the outline (PR #124), which does entry 74's action item. She read the professor's demo video requirements and drafted the split (entry 78). She opened PR #145 at 23:24 ET: mutation testing with Stryker for `src/lib/`, with the Vitest runner and an npm script, and the mutation score recorded. Barbara merged PR #142 on Dec 12 at 14:33 ET and approved PR #145 at 14:35 ET. Blockers: none.

### 80 · 2026-12-12 · Review

- **Time (ET):** 14:31
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's fix on PR #144 for Ziye's review catch that reset links worked only in the browser that requested them; the new commits `5eded66..b2e9f9e`; her request that Ziye look at them before the merge.
- **Decisions made:** None; informational. Barbara fixed the reset link instead of adding a note; Ziye has not replied in this thread.
- **Action items (owner):** Ziye: look at commits `5eded66..b2e9f9e` on PR #144 before Barbara merges it. Barbara: after the merge, switch the hosted email template and test a reset from a phone. The hosted Supabase settings are already an action item in entry 77.
- **Notes:** Completed: the reset email now links with a `token_hash`, and `/auth/reset` shows a "Continue to reset your password" button that verifies it with `verifyOtp`, so the link works on any device, and scanners or other sites cannot use it up. The reset page shows which account is being reset, and every page sends frame headers. The security reviewer ran twice more, with no blocking findings; both reports are on PR #144. Ziye's approval from entry 79 is still on the PR. Blockers: none; the merge waits on Ziye's look at the new commits.

### 81 · 2026-12-12 · Standup

- **Time (ET):** 16:38
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup for Dec 12: the PR #144 rework, the hosted Supabase settings, her review of PR #145, the shortened blog (PR #124) and the log PR #146; next, her part of the video (#44), the steps after PR #144 merges, and the retrospective; what she asks of Ziye; a question on the professor's answer about the video order.
- **Decisions made:** None; informational. Barbara proposed that she take Part B of the video; Ziye's agreement is in entry 82.
- **Action items (owner):** Barbara: record Part B, Architecture and AI Workflow, of the video (#44) before Dec 15. Barbara: after PR #144 merges, take the blog screenshots: Ziye's dashboard shot, with emails covered, and her own summary report crop. Ziye: look at commits `5eded66..b2e9f9e` on PR #144 (done; see entry 82); merge PR #145 (done; see entry 83); review PR #124 and PR #146 (done; see entry 82). Barbara's merge of PR #144, the hosted email template and the reset test from a phone are already action items in entries 79 and 80, the production walkthrough in entry 77, and finishing PR #143 on Dec 15 and Ziye's reflection and retrospective notes in entry 75 (done; see entry 83). Both: publish the blog by Dec 14, already in entry 75.
- **Notes:** Completed: the PR #144 rework and the security reviewer's two runs are in entry 80. Barbara also tested the reset end to end locally (the link opened in a second browser, a new password saved, a reused link refused), and fixed the dashboard's width on phones (375 px). On the hosted Supabase project, "require current password" is on and the minimum password length is 8, which does entry 77's action item. Her merge of PR #142 and her approval of PR #145 are in entry 79; her non-blocking notes on PR #145: the last acceptance box should say "reviewed by Barbara", maybe add `.stryker-tmp` to the tsconfig exclude, and note in `docs/mutation-testing.md` that the score predates #144. On PR #124 she added the AI line, marked it ready and cut it to 2,000 words, mostly wording plus the "A few shorter ones" list, with Ziye's digest paragraph unchanged, which does entry 74's action item. She opened PR #146 (https://github.com/blouyakis/on-track/pull/146) at 16:03 ET, log entries 72–80 with both Dec 11 standups. Her OnTrack entries are up to date through Dec 12. She ticked the finished boxes on #30 and #45 and moved #42 to In Review on the board. Blockers: none; PR #144 waits on Ziye's look at the new commits.

### 82 · 2026-12-12 · Planning

- **Time (ET):** 17:33
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's reply to Barbara's standup: her approvals and merges of PR #124 and PR #146; her look at the PR #144 rework; Barbara's notes on PR #145; her reflection and retrospective notes; the OnTrack entries; the video split and order (#44).
- **Decisions made:** Barbara proposed in entry 81 that she take Part B (Architecture and AI Workflow) of the video, and Ziye agreed and takes Part A (Problem and Live Demo), which settles the split left open in entry 78. Barbara offered to merge PR #144 once Ziye had looked at commits `5eded66..b2e9f9e`; Ziye looked at them and agreed. Ziye proposed that we use our order until the professor answers, and cut the parts together in his order if he prefers it; still open.
- **Action items (owner):** Barbara: merge PR #144. Ziye: work through Barbara's notes on PR #145 and merge it (done; see entry 83). Ziye: add Dec 12's entries to OnTrack and send Barbara a screenshot. Ziye's reflection and retrospective notes are already action items in entry 75 (done; see entry 83), and telling Barbara the professor's answer in entry 78.
- **Notes:** Completed: Ziye approved and merged PR #124 (https://github.com/blouyakis/on-track/pull/124, #42) at 17:26 ET, and approved PR #146 at 17:26 ET and merged it at 17:27 ET. The professor had not replied about the video order. Blockers: none.

### 83 · 2026-12-12 · Standup

- **Time (ET):** 19:18
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup for Dec 12: her look at PR #144, her merges of PR #124, PR #146 and PR #145, her reflection (PR #147) and her retrospective notes (PR #143); next, the OnTrack entries, the dashboard screenshot, the video and the retrospective; what she asks of Barbara.
- **Decisions made:** None; informational. The video split and Ziye's go-ahead on PR #144 are in entry 82.
- **Action items (owner):** Barbara: review PR #147 (https://github.com/blouyakis/on-track/pull/147, #45). Ziye: once Barbara has merged PR #144 and it is deployed, take her dashboard screenshot in the new UI, with emails covered, for the blog. Ziye: on Dec 14, record Part A of the video, then edit the two parts together. Both: finalize the retrospective (PR #143) on Dec 15, from where everything stands by then. Ziye: add Dec 12's entries to OnTrack and tell Barbara once they are all in; this replaces the screenshot in entry 82's action item. Barbara's merge of PR #144 is already an action item in entry 82.
- **Notes:** Completed: her look at PR #144 and the merges of PR #124 and PR #146 are in entry 82. On PR #145 she changed the last acceptance box to "reviewed by Barbara" and noted in `docs/mutation-testing.md` that the score predates #144, then merged it at 18:50 ET, which closed #47. She left out the tsconfig change, since a stopped run is rare and `.stryker-tmp` is already ignored by git, ESLint and Vitest. She opened PR #147 at 17:49 ET: her reflection in `docs/reflections/ziye.md`, about 550 words, on the Playwright MCP and worktrees, the Orca coordinator, the `parsePlannedHours` bug that mutation testing caught, and the digest. She pushed her part of the Sprint 2 retrospective (what went well, what was hard, what she would change) to PR #143's branch at 19:01 ET. Both do entry 75's action items. PR #144 is still open, with her approval from entry 79. Blockers: none; the professor had not replied about the video order.

### 84 · 2026-12-12 · Async update

- **Time (ET):** 19:35
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's OnTrack entries caught up through Dec 12; PR #148 (https://github.com/blouyakis/on-track/pull/148), log entries 81–83 and both Dec 12 standups, for Barbara's review; the standup links in Ziye's OnTrack entries, which work once it merges.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: review PR #148 (done; see entry 85).
- **Notes:** Completed: Ziye's OnTrack entries are up to date through Dec 12, which does entry 83's action item. She opened PR #148 on Dec 12 at 19:26 ET. Blockers: none.

### 85 · 2026-12-13 · Standup

- **Time (ET):** 16:22
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup for Dec 13: Ziye's reflection (PR #147) and the log PR #148, PR #144 live on production, PR #150 for the spam note (#149), and Part B of the video (#44); next, the security review on PR #150, today's log entries, the blog and the retrospective; what she asks of Ziye.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: post the security review on PR #150. Barbara: write Dec 13's log entries with `/log`. Barbara: add the images to the blog (#42, https://github.com/blouyakis/on-track/issues/42) and re-check its numbers; publishing on dev.to by Dec 14 and finishing the retrospective (PR #143) on Dec 15 are already action items in entry 75. Ziye: review PR #150 (https://github.com/blouyakis/on-track/pull/150, #149). Ziye: for Part A of the video, put her camera in the bottom-right corner, use 110% browser zoom, and end A2 without a goodbye, since it leads into Part B. Ziye's dashboard screenshot and her recording of Part A are already action items in entry 83.
- **Notes:** Completed: Barbara removed the stale "which is not merged yet" line from Ziye's reflection, merged PR #148 at 13:19 ET and PR #147 at 13:23 ET, and ticked Ziye's reflection box on #45, which does the review items in entries 83 and 84. She merged PR #144 at 12:54 ET, which closed #43, and it is live on production; this does entry 82's action item. She switched the hosted reset email to the new link, tested a reset from her phone and walked through both roles on production, which does the action items in entries 80 and 77; Ziye can take her dashboard screenshot now. She opened PR #150 at 13:16 ET, which adds a note to check spam or junk to the reset and sign-up messages; the security reviewer found nothing. Part B of the video is recorded and assembled: B1 runs 1:06 and B2 3:06, 4:12 together, which does entry 81's action item; both files and the script with the shot list are in our shared Google Drive folder. Her OnTrack entries are up to date through Dec 13. Blockers: none.

### 86 · 2026-12-13 · Async update

- **Time (ET):** 17:38–18:11
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's updates since her standup: the security review and a fix on PR #150; PR #151 for log entries 84 and 85; the dev.to copy of the blog (#42) and the dashboard screenshot it still needs; her notes on the retrospective (PR #143); the acceptance boxes on the closed Sprint 2 issues and on #44; her offer to submit both projects to the showcase form.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: review PR #151 (done; see entry 87). Ziye: take the dashboard screenshot with the names shown as "Barbara" and "Ziye" instead of emails, and no invite code (done; see entry 87). Ziye: look at Barbara's notes on PR #143. Barbara: submit Project 2 and Project 3 to the showcase form once it is ready. Ziye's review of PR #150 is already an action item in entry 85 (done; see entry 87), and agreeing on the retrospective's "What we would change next time" on Dec 15 in entry 75.
- **Notes:** Completed: Barbara posted the security review on PR #150, with nothing blocking, which does entry 85's action item, and fixed the AI review's nit in a new commit, since the README still quoted the old sign-up message; all checks passed. She opened PR #151 (https://github.com/blouyakis/on-track/pull/151), log entries 84 and 85 and her Dec 13 standup, which does entry 85's `/log` action item. The dev.to copy of the blog is in our shared Google Drive folder, with the numbers updated (1,338 tests, 82 of 83 merged PRs with a disclosure) and her summary report image added; only Ziye's dashboard screenshot was missing. She updated PR #143 to Dec 13 and added her notes, with a new point under "What went well" crediting Ziye's review of PR #144 for finding the reset-link problem. She ticked the acceptance criteria on the 10 closed Sprint 2 issues, 8 of them Ziye's (#137, #136, #125, #120, #115, #48, #47, #116), since their PRs were merged and reviewed, and ticked "Script written" on #44. Blockers: none.

### 87 · 2026-12-13 · Async update

- **Time (ET):** 23:37–23:55
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's reply to Barbara's updates: her merges of PR #150 and PR #151; the dashboard screenshot for the blog; Barbara's new point in the retrospective (PR #143); Ziye's proposals for its "What we would change next time"; her plan for Part A of the video (#44); her first draft of the Project 3 slides, which the showcase form asks for.
- **Decisions made:** Barbara added a point under "What went well" crediting Ziye's review of PR #144 (entry 86), and Ziye agreed. Barbara asked in entry 85 for Part A to have the camera in the bottom-right corner, 110% browser zoom, and A2 ending without a goodbye, and Ziye agreed.
- **Action items (owner):** Ziye: record Part A on Dec 14, edit it together with Part B, and send it to Barbara to check (done; see entries 88 and 91). Ziye: add the video link to the README once we are both happy with the video (PR #153; see entry 89). Barbara: look at the draft Project 3 slides (done; see entry 88). Both: finalize "What we would change next time" in PR #143 on Dec 15, from Ziye's proposals in Notes.
- **Notes:** Completed: Ziye approved and merged PR #150 (https://github.com/blouyakis/on-track/pull/150, #149) on Dec 13 at 22:33 ET and PR #151 at 22:35 ET, which does the review items in entries 85 and 86; #149 is closed. She took the dashboard screenshot in the overseer view, with the names shown as "Barbara" and "Ziye", no emails and no invite code, and the planned-hours Save buttons visible; she posted it in Slack, uploaded it to our Drive folder and added it to the dev.to Markdown file, which does the action items in entries 83 and 86. Her proposals for "What we would change next time": run the database tests in CI (`npx supabase test db`) from the first week; log in OnTrack in the same sitting as the standup or the PR, with a reminder that does it for us; do the UI polish alongside the features, not after them; run mutation testing in the first week, not the last; keep at most two of one person's PRs waiting for review at a time, and open each when it is ready, not in a batch; tick the acceptance criteria in the PR before it merges, with `/open-pr` reminding the author. The showcase form also asks for a public Google Slides link, from the professor's template; Ziye's Project 3 draft is in our Drive folder, without the video link yet. Blockers: none.

### 88 · 2026-12-14 · Review

- **Time (ET):** 16:12–16:59
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's look at the Project 3 slides (https://docs.google.com/presentation/d/1ocuZ21umOzbXqy9S7fcYwJ5RGtKJHe2u/edit?slide=id.p1#slide=id.p1); adding more screenshots to them; the final video in our Drive folder, with the invite code blurred but visible for a moment while the page scrolls, and the emails not blurred; adding the video link to the repo and the slides.
- **Decisions made:** Barbara proposed adding the screenshots to the Project 3 slides, and Ziye agreed and asked which ones.
- **Action items (owner):** Barbara: watch the video and say whether the emails should be blurred too. Barbara: say which other screenshots to add to the Project 3 slides. Ziye: add them. Ziye: once Barbara is happy with the video, add its link to the repo and the slides (done; see entries 89 and 91).
- **Notes:** Completed: Barbara looked at the Project 3 slides and said they look good. Ziye uploaded the final video to our Drive folder, with the invite code blurred. Slide 3 has the dashboard screenshot from the blog. Blockers: none.

### 89 · 2026-12-14 · Review

- **Time (ET):** 21:16–21:20
- **Format:** Async (Slack)
- **Topics discussed:** PR #153 (https://github.com/blouyakis/on-track/pull/153, #44), the demo video link under the live app link in the README; PR #152 (https://github.com/blouyakis/on-track/pull/152, #42), the same link at the end of the blog's second paragraph and the dashboard screenshot in the "Parallel work" section, in the same spot as in the dev.to copy; Barbara's catch on PR #152's closing keyword; the video's sharing setting; Ziye's commit on the retrospective (PR #143); the video link in the slides and the dev.to copy.
- **Decisions made:** Barbara asked Ziye to change PR #152's closing keyword, and Ziye agreed and reworded it, so that Barbara's publishing PR closes #42.
- **Action items (owner):** Barbara: re-review PR #152 (done; see Notes). Barbara: watch the final cut, tick the two boxes on #44 and approve PR #153 (PR #153 merged; see Notes). Barbara: open the PR that publishes the blog and closes #42.
- **Notes:** Completed: Barbara requested changes on PR #152 and commented on PR #153 on Dec 14 at 21:13 ET. Ziye reworded PR #152's line to "Part of issue 42…", so its Development field is empty. The Drive video is set to "Anyone with the link can view", and Ziye checked that it plays in a signed-out browser. She added a commit to PR #143 that marks the video as done, with its link, and updates the numbers to Dec 14 (merged PRs, standups, log entries, and #149 and #150 moved to done), and added the video link to the slides and the same line to the dev.to Markdown file in our Drive folder. Ziye suggested looking at the retrospective after we submit. Barbara approved and merged PR #152 on Dec 15 at 09:14 ET and PR #153 at 09:17 ET; #44 is closed. Blockers: none.

### 90 · 2026-12-14 · Review

- **Time (ET):** 23:48
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's Project 2 slides (https://docs.google.com/presentation/d/1gKV8fDIULuHnkMs6QOCJ5A4B8RkKYFHo/edit), since the showcase form asks for slides for both projects; which other screenshots to add to the Project 3 slides; who submits the showcase form.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: look at the Project 2 slides. Barbara: say which screenshots to add to the Project 3 slides, or add them herself; already an action item in entry 88. Both: settle who submits the showcase form, and submit it on Dec 15.
- **Notes:** Completed: Ziye made the Project 2 slides. Slide 3 of the Project 3 slides already has the dashboard screenshot from the blog. Barbara offered in entry 86 to submit the form; Ziye offered to fill it out and submit it on Dec 15 if everything looks good. Blockers: none.

### 91 · 2026-12-15 · Standup

- **Time (ET):** 00:22
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's standup for Dec 14: Part A of the video and the final cut, the video link in the slides and the dev.to copy, the Project 2 slides, PR #153 and PR #152, and her commit on the retrospective (PR #143).
- **Decisions made:** None; informational.
- **Action items (owner):** None. Barbara's reviews of the video, the slides and the PRs are action items in entries 88 to 90.
- **Notes:** Completed: Ziye recorded Part A of the video, edited it together with Barbara's Part B and uploaded the final video to our Drive folder, with the invite code blurred, which does the action items in entries 78, 83 and 87. She added the video link to the Project 3 slides and the dev.to Markdown file, made the Project 2 slides, opened PR #153 and PR #152, reworded PR #152's closing-keyword line, and added a commit to PR #143 that marks the video as done and updates the numbers to Dec 14; these are in entries 88 to 90. No blockers were listed.

### 92 · 2026-12-15 · Standup

- **Time (ET):** 10:28
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's standup for Dec 15: the blog published on dev.to (#42) and her blog PR; the four slides she added to the Project 3 deck; the invite code and the emails in the video; the showcase form; the finished retrospective (PR #143); what she asks Ziye to review.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: as the project's overseer, replace the invite code in OnTrack, so the code that shows for a moment in the video no longer works; the video needs no re-edit. Ziye: keep or blur her own email in the video, as she prefers. Ziye: submit the showcase form, with the blog link and the video and slides links. Ziye: re-review and approve PR #143 today, before the submission, since the retrospective is one of the deliverables. Ziye: review PR #154 (https://github.com/blouyakis/on-track/pull/154) and PR #155 (https://github.com/blouyakis/on-track/pull/155, #42).
- **Notes:** Completed: Barbara published the blog on dev.to (https://dev.to/barbara_louyakis_e001e3b9/two-humans-one-claude-building-a-team-app-with-guardrails-not-just-prompts-28d3), with Ziye's dashboard screenshot and the video link, a cover image, and the PR count updated to the final number (88 of our 89). Her merges of PR #152 and PR #153 are in entry 89. She opened PR #155 at 10:29 ET, which adds the README link to the blog and closes #42, which does entry 89's action item. She added four slides to the Project 3 deck: "The app" (the home page) before Design; "Project log" (the log filtered to Dec 12, with Ziye's standup) after the dashboard slide; "PDF reports" (the summary report); and "How we work with Claude Code" (the setup diagram) after "Technologies used". The screenshots show our names instead of emails, with no invite code. She also updated the PR count on "What we're proud of" and added a Blog link next to App and Code on the title slide. She looked at both decks and watched the video, which does the action items in entries 88 and 90; she is fine with her own email staying in the video. She asked Ziye to submit the showcase form, which settles entry 90's question. She finished PR #143: the final numbers, both OnTrack exports (207 entries, 171 h), and "What we would change next time" with Ziye's six points, which include Barbara's three; the Dec 15 item in entry 87 waits only on Ziye's approval. Her OnTrack entries are up to date through Dec 15. No blockers were listed.

### 93 · 2026-12-15 · Async update

- **Time (ET):** 10:28–11:37
- **Format:** Async (Slack)
- **Topics discussed:** Ziye's reply to Barbara's standup (entry 92): the published blog and the four new slides in the Project 3 deck; Ziye's plan for the day (reviewing PR #143, PR #154 and PR #155, replacing the invite code, submitting the showcase form); Barbara's offer to refresh the OnTrack exports once both of our logs are complete, in one last PR.
- **Decisions made:** None; informational.
- **Action items (owner):** Ziye: review PR #143, PR #154 and PR #155 (done; see Notes). Ziye: replace the invite code and submit the showcase form; already action items in entry 92 (done; see entries 95 and 96). Ziye: refresh the OnTrack exports and the retrospective's numbers once both logs are complete (#156, https://github.com/blouyakis/on-track/issues/156).
- **Notes:** Completed: Ziye said the "The app" and "How we work with Claude Code" slides help tell the story, and liked the Blog link on the title slide. Ziye merged PR #155 (https://github.com/blouyakis/on-track/pull/155) at 11:21 ET, which closed #42, PR #154 (https://github.com/blouyakis/on-track/pull/154) at 11:25 ET, and PR #143 (https://github.com/blouyakis/on-track/pull/143) at 11:37 ET, which does the review items in entry 92 and the Dec 15 item in entries 75 and 87. After Barbara's offer, Ziye opened #156 at 11:35 ET to do the final export, so it is done as soon as both logs are in. Blockers: none.

### 94 · 2026-12-15 · Review

- **Time (ET):** 11:48–11:55
- **Format:** Async (Slack)
- **Topics discussed:** PR #158 (https://github.com/blouyakis/on-track/pull/158, #157), which adds the MIT License, since the showcase form asks for it; Barbara's review.
- **Decisions made:** Barbara approved PR #158.
- **Action items (owner):** Ziye: merge PR #158 (done; see entry 95).
- **Notes:** Completed: Ziye opened issue #157 (https://github.com/blouyakis/on-track/issues/157) at 11:39 ET and PR #158 at 11:40 ET. Barbara approved PR #158 at 11:50 ET and said to merge it whenever ready. Blockers: none.

### 95 · 2026-12-15 · Async update

- **Time (ET):** 11:55–11:59
- **Format:** Async (Slack)
- **Topics discussed:** Barbara's status: her review of PR #158 in OnTrack and her Sprint 2 logs; the #156 PR and the retrospective's PR count, which #158 and the #156 PR bring to 91 merged PRs; the invite code; who submits the Canvas assignment; the text for the Canvas submission; the personal homepages on the showcase form; who submits the Project 2 showcase form.
- **Decisions made:** Ziye asked whether to give both of our GitHub profiles as the personal homepages on the showcase form, and Barbara agreed. Ziye proposed that each of us submits the Canvas assignment separately, using Barbara's text, and Barbara agreed.
- **Action items (owner):** Ziye: submit the showcase form for Project 3, then for Project 2 (done; see entry 96). Ziye: add the last OnTrack logs, then do the final export and open the #156 PR, with the retrospective's PR count updated. Barbara: review the #156 PR as soon as it is up. Both: submit the Canvas assignment, each separately, with Barbara's text.
- **Notes:** Completed: Barbara added her review of PR #158 to OnTrack, so her Sprint 2 logs are complete. She posted the text for the Canvas submission: a list of the deliverables (the repo and its `.claude` setup, the live app, CI/CD, the blog, the video, the reflections, the showcase form submitted by Ziye with the slides, our pair process, and the bonus items). Ziye merged PR #158 at 11:55 ET, which closed #157, and GitHub now shows the repo's license as MIT. Ziye replaced the invite code in OnTrack, so the code that shows for a moment in the video no longer works, which does entry 92's action item. Barbara asked whether she should submit the Project 2 showcase form; Ziye said Ziye would submit both. Blockers: none.

### 96 · 2026-12-15 · Async update

- **Time (ET):** 12:20–12:21
- **Format:** Async (Slack)
- **Topics discussed:** The release for the submission after the last PR merges; the showcase forms for both projects; the professor's showcase site; Project 2's health check.
- **Decisions made:** None; informational.
- **Action items (owner):** Barbara: merge the #156 PR, then make the release for the submission. Ziye: tell Barbara once the #156 PR is up. Ziye: check the professor's showcase site again for both projects. Barbara: check Project 2's Supabase project and restore it if it is paused; no rush.
- **Notes:** Completed: Ziye submitted the showcase form for both projects, which does the action items in entries 92 and 95; neither project is on the professor's showcase site yet. Project 2's home page loads, but its health check returns 503, probably because its Supabase project was paused for inactivity. Ziye started on the #156 PR. Blockers: none.

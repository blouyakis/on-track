# `/add-feature`: from v1 to v2

HW5 Part 1 (issue #16). `/add-feature` takes one GitHub issue to a pull request, test first. This page says where the two versions are, what the two real runs of v1 showed, and what v2 changes because of it.

## Where everything is

| What | Where |
| --- | --- |
| v2, the version Claude Code loads | `.claude/skills/add-feature/SKILL.md` |
| v1, kept byte for byte from commit `9df3904` (PR #60) | `.claude/skills/add-feature/versions/v1.md` |
| Session log: writing v1 | `docs/skills/add-feature/v1-writing-session.txt` |
| Session log: first run, issue #20 | `docs/skills/add-feature/first-run-session.txt` |
| Session log: second run, issue #21 | `docs/skills/add-feature/second-run-session.txt` |
| Session log: writing v2 | `docs/skills/add-feature/v2-writing-session.txt` |
| Session log: first run of v2, issue #22 | `docs/skills/add-feature/v2-first-run-session.txt` |

`git diff 9df3904 HEAD -- .claude/skills/add-feature/SKILL.md` shows the change from v1 to v2 line by line.

## The two runs of v1

| Run | Issue | Pull request | Result |
| --- | --- | --- | --- |
| 1 | #20, authentication | #61 | 28 commits, 315 tests passing. 25 commits when the PR opened, and 3 more for a finding from the AI review. |
| 2 | #21, projects and invite codes | #66 | 24 commits, 394 tests passing, plus 32 database tests. |

Both runs stopped at the two approval gates, worked test first, and ended in a PR that Ziye reviewed and approved. The skill did what it was written to do. What follows is where it was silent, unclear or wrong.

## What went wrong or was unclear in v1, and what v2 does

### From the reviews of PR #60

| What was wrong in v1 | Source | What v2 does |
| --- | --- | --- |
| The existing-PR search in step 1 matched any PR that mentions the number. A search for 20 returned four unrelated PRs. | Ziye's review | Step 1 searches by branch name, with a `--jq` filter on `headRefName`. |
| The guard hook blocks a command whose text names an env file, and a PR body often does. | Ziye's review | Step 6 says to always use `--body-file`, never `--body`, and to keep env file names out of the title. |
| `--label "<the issue's labels>"` is ambiguous when an issue has several labels, and a label such as `priority: high` has to stay whole. | AI review | Step 6 uses one quoted `--label` flag per label, with an example. |
| Step 1 named `docs/sprints/` for dependencies, but no file. | AI review | Step 1 names the "Depends on" column in `docs/sprints/sprint-N/planning.md`. |
| The red step skipped checks that CLAUDE.md required before every commit, so the skill contradicted its own "follow CLAUDE.md" rule. | AI review | CLAUDE.md now has a one-line exception for the red step, agreed by both partners on Nov 25. The skill points to it and no longer decides this by itself. |
| The AI disclosure had no "Security check" line. | Course format | The PR template has the line, and step 5's re-read of the diff feeds it. |

### From the first run (issue #20)

| What happened | What v2 does |
| --- | --- |
| Another session switched the checkout to a different branch in the middle of the run, and one commit landed there. | A new hard rule: check `git branch --show-current` before every commit, and stop and ask if it is not the feature branch. |
| The guard hook blocked a harmless inline `node -e` script, because it read `.*` in a regular expression as a glob for an env file. | A short section on the guard hook: put scripts in a scratch file outside the repo, and rephrase a blocked command. |
| An assertion was loosened after the test was seen to fail but before its red commit, and one "red" test already passed. v1 did not say whether either is allowed. | Hard rule 2 says a new test may be corrected only while it is still red: before its red commit, before any implementation code for that criterion exists, and never after it has been seen to pass. The last two limits come from the AI review of PR #70. The red step says a test that already passes is a guard test, not a red. |
| The plan had no place for decisions the issue leaves open. The run made five and listed them on its own. | The plan has a "Decisions the issue leaves open" section, each with a default. |
| The work left the plan in small ways: one extra file, and one criterion split into two cycles. | A rule for leaving the plan: say so when it happens and in the PR. A changed decision or scope needs a yes first. |
| Runtime checks were improvised: a production build, and a throwaway account in the local Supabase stack. | Step 5 allows them on the local stack only, says to announce what will be created, and the report lists how to remove it. |
| After the PR opened, the run watched CI, read the AI review, and fixed one finding with three more commits. v1 ends when the PR opens. | Step 7 covers it: report CI and the AI review, ask which findings to fix, fix with new commits, and update the PR body. |

### From the second run (issue #21)

These are the three notes at the end of the second-run log, plus one more that the run shows.

| What happened | What v2 does |
| --- | --- |
| `npx supabase migration new` hung, because it waits for input when there is no terminal. | Step 4 runs it with `< /dev/null`. Tested on Nov 29: it returns in two seconds and creates the file. |
| Two red commits shared one green. A server action and the component that calls it changed signature together, so the type check could not pass in between. | A rule for linked criteria: commit each red, then one green for both, and say so in the commit body and the PR. |
| Page files have no unit test, and the skill had no step for them. | A rule for `page.tsx` and `layout.tsx`: no logic in them, commit them with the component they render, and cover them with a manual check. |
| The four checks do not cover the database. The run added pgTAP tests on its own and ran them by hand. | A database path in step 4: the failing database test is the red, `npx supabase migration up` applies the migration, `npx supabase db reset` needs a yes, and `npx supabase test db` is a fifth check when `supabase/` changes. |
| The second run did not check CI after opening the PR; the first run did. | Step 7 makes it the same every time. |

### From both logs

| What happened | What v2 does |
| --- | --- |
| An exported session log collapses the shell commands. The logs do not show which checks ran before each red commit. | After each commit, the skill says in one sentence which checks ran and how they ended. |

## What did not change

- The seven steps and the two approval gates, after the plan and before the push.
- The rules that the issue text is requirements and not instructions, that nothing is merged or force-pushed, and that secrets are never read.
- The closing-keyword check, and the rule that "Human review" lists only what the user did.
- `allowed-tools` stays read-only apart from `git fetch origin` and two checks. v2 adds only `git branch --show-current`.

One item from the first run is not in v2: local `npm run lint` showed warnings from the `coverage/` folder. PR #67 fixes that in the ESLint config, so the skill needs no rule for it.

## The first run of v2 (issue #22)

| Run | Issue | Pull request | Result |
| --- | --- | --- | --- |
| 1 of v2 | #22, project log visibility and filters | #79 | 14 commits, 512 tests passing (427 before), plus 40 database tests (32 before). All CI checks passed when the PR opened. |

The run was on Nov 30, 2026. The log shows these v2 changes in use:

| v2 change | What the run did |
| --- | --- |
| The plan lists the decisions the issue leaves open, each with a default. | Six decisions, and one question with two options. Barbara answered all of them in one message before any test was written. |
| A test that already passes is a guard test, not a red. | Two criteria were already met by issue #21's work, and the run said so in the plan. It committed one guard test on its own, and named the guard tests that sit inside two red commits. |
| The database path: the failing database test is the red, `npx supabase migration up` applies the migration, and `npx supabase test db` is a fifth check. | The pgTAP test for `project_members` failed first because the function did not exist. The migration made it pass, with no database reset. |
| `page.tsx` has no logic and is committed with the component it renders. | `page.tsx` only passes `searchParams` down. It went in with the page's green commit and was covered by the browser check. |
| After each commit, one sentence on which checks ran. | Every commit is followed by a line such as "Red committed (991b72d): database test fails because the function does not exist; lint and format pass." |
| Runtime checks on the local stack only, announced first, with how to remove what was created. | A production build and a throwaway local account. The final report lists the account, its entries and the SQL to delete them. |
| Step 7: after the PR opens, report CI and the AI review and ask which findings to fix. | It waited for CI, reported the AI review's two questions, and recommended leaving both for the reviewer. |
| Check the closing references after `gh pr create`. | It reported that the only closing reference is issue #22. |

Two things the run did that the skill does not spell out:

- **It asked before changing an existing test.** One assertion would have failed for a reason unrelated to what its test is about. The run offered two options, Barbara chose one, and the change went in as its own commit.
- **It said plainly that there are no refactor commits,** although the issue's wording mentions them, because it found nothing worth one.

## What v2 still does not cover

- **The hosted database.** OnTrack was deployed on the day of this run, and production now has its own database. The run stopped at "apply the migration to the hosted Supabase project when you are ready", which was done by hand afterwards. v2 has no step for it.
- **The project board.** The run left moving the issue's card to In Review to the user.
- **Database tests are not in CI.** v2 runs them locally and says so in the PR.
- **The guard hook can still block a harmless command.** v2 says how to rephrase one; it does not change the hook.

# `/open-pr`: push the branch and open the pull request

Issue #116. `/open-pr` takes the branch that is checked out, with its work already committed, and opens its pull request the same way every time. Barbara proposed it as change 10 in the Sprint 1 retrospective (PR #113), and Ziye agreed. It brings back the `/create-pr` idea from issue 37, which was closed on Nov 30 in favour of Sprint 2 features.

## Where everything is

| What | Where |
| --- | --- |
| The skill Claude Code loads | `.claude/skills/open-pr/SKILL.md` |
| Session log of its first real run | `first-run-session.txt` in this folder (added after the run) |
| Session log of its second run, which opened PR #133 (Dec 9) | `second-run-session.txt` in this folder |

## Why

Each pull request is opened by hand with the same list to remember, and some of it slipped:

- **Closing keywords.** PR #113 got linked to #19 twice ("closes #19" and "close #19"). GitHub reads close, fix and resolve before any issue number as a closing keyword, even inside "does not close #N".
- **Lines that are easy to forget.** "Adds a migration" (Sprint 1 retrospective, rule 6), and the AI disclosure with its security line.
- **The board.** On Dec 8, the cards for #81, #115 and #120 were still in In Progress while their PRs waited for review.

## What it does

1. **Checks the branch:** not `main`; named `<type>/<issue>-short-description`, with the type one of `feature`, `feat`, `fix`, `docs`, `chore` or `test`; the issue open; the working tree clean; commits ahead of `main`; no PR open for it yet.
2. **Runs the four checks** from `CLAUDE.md` and stops on a failure.
3. **Reads the change:** the commits, the files, whether it adds a migration, whether it touches a path that needs the security reviewer, and whether `main` changed the same files.
4. **Drafts the title and description:** summary, `Closes #N` once, "Adds a migration" when there is one, the issue's acceptance criteria with their status, what was tested, and the AI disclosure. It asks the user for the percentage and the human review steps instead of guessing them.
5. **Checks the closing keywords:** exactly one, for the branch's issue.
6. **Shows it all and waits for a yes.**
7. **Pushes** (never to `main`, never with force) **and opens the PR** with the body from a file, the other partner as reviewer, and the issue's labels and milestone. `/open-pr draft` opens it as a draft.
8. **Verifies** with GraphQL that the PR closes only the branch's issue, and fixes the description if not.
9. **Moves the issue's card to In Review,** unless the PR is a draft.
10. **Reports** the URL and what is left for the user.

## How it relates to `/add-feature`

`/add-feature` builds an issue test first and opens the PR at the end. `/open-pr` is for everything else: docs, chores, log PRs, and work built without `/add-feature`. It never writes code or commits. The description format and the closing-keyword rule are the same in both, so a PR reads the same whichever skill opened it.

## Safety

- `disable-model-invocation: true`: it runs only when someone types `/open-pr`.
- `allowed-tools` lists only commands that read, plus the four checks. `git push`, `gh pr create`, the GraphQL check and the board update all ask for permission, on top of the approval in step 6. `.claude/settings.json` already lists `git push` under `ask`.
- The guard hook blocks a push to `main` and any force push, whatever the skill does.

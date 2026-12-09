# Sub-agents: evidence of use

Issue #35. OnTrack has one custom sub-agent, [`.claude/agents/security-reviewer.md`](../../.claude/agents/security-reviewer.md). This page says what it is, how to run it, and what its first run on a real pull request found.

## What it is

A read-only reviewer that looks at one pull request, branch or diff for security problems only:

- where the user's identity and role come from, and whether the visibility functions run before a read or a write;
- Row Level Security and `security definer` functions in migrations;
- validation on the server, and how user input is shown;
- secrets and configuration;
- the OWASP top 10 risks that apply to this app.

It reports findings with Conventional Comments labels and never edits files. It is also the third of the project's security gates (issue #36). `CLAUDE.md` says when to run it.

## How to run it

In a Claude Code session started in the repo:

```text
Use the security-reviewer subagent to review pull request 79.
```

From a shell, as its own session. This is the command the first run used, plus `git ls-tree`, which that run asked for and was refused:

```bash
claude --agent security-reviewer \
  -p "Review pull request 79 in this repository. The checkout you are running in is on a different branch, so read the changed files as they are at the pull request's head commit." \
  --allowedTools "Read" "Grep" "Glob" \
    "Bash(gh pr view *)" "Bash(gh pr diff *)" "Bash(gh pr checks *)" \
    "Bash(git show *)" "Bash(git diff *)" "Bash(git log *)" "Bash(git ls-tree *)" \
    "Bash(git status)" "Bash(ls *)" \
  --output-format json > review.json
```

`jq -r .result review.json` prints the report. In this mode a tool call that is not on the list is refused, so the agent cannot write, commit, push or comment even if it tried. The sub-agent's own tool list cannot limit Bash to single commands, which is why the list is given here.

## Runs

| Date | Reviewed | Result | Report |
| --- | --- | --- | --- |
| Nov 30, 2026 | PR #79 (project log filters, issue #22) at `7ab85e2` | No blocking findings, two non-blocking questions | [`security-reviewer-pr-79.md`](security-reviewer-pr-79.md) |
| Dec 7 and 8, 2026 | PR #118 (Reports at the top and PDF polish, issue #115): up to `e5616af`, then `e5616af..9fb0337` (addendum 1) and `9fb0337..e1578c3` (addendum 2, the planned-hours read) | No blocking findings. One question on font provenance (answered with upstream checksums), one on contributors seeing planned hours (intended), two test suggestions (one done, one left for a follow-up) | [`security-reviewer-pr-118.md`](security-reviewer-pr-118.md) |
| Dec 7, 2026 | PR #119 (replace the invite code and remove a contributor, issue #81) at `41abb72` | No blocking findings, one non-blocking suggestion, fixed in the same PR | [`security-reviewer-pr-119.md`](security-reviewer-pr-119.md) |

### The first run in numbers

- 26 turns, 2 minutes 46 seconds, about $1.86.
- It read all 11 changed files at the pull request's head, plus the two earlier migrations and `src/lib/visibility.ts`.
- One tool call was refused: `git ls-tree`, which was not on the allowed list. The agent carried on without it. Its instructions and the command above now include it.
- Barbara's Claude Code session then checked 20 of the report's file and line references against the head commit. All were correct.

### What was done with the two questions

1. **Is email confirmation on in the hosted project?** The agent could not see the hosted settings, and the app now shows a member's email as their name. It is on, with the emails sent through the project's own mail account: the hosted project's public auth settings report that addresses are not confirmed automatically, and both sign-ups on production on Nov 30 were sent a confirmation email, with sign-in tried only after following its link (issue #28, PR #78).
2. **A leaked invite code now also exposes members' emails.** Joining needs only the code, and nothing lets an overseer change a code or remove a member. PR #79 already says that members see each other's emails; the missing part is a way to recover from a leaked code. This is recorded as a known issue in the main README, and issue #81 is the follow-up: let the overseer replace a code and remove a member. PR #119 does that. A display name instead of the email is a separate decision.

The report also lists what it did not check: the hosted database, the running app, and code the change does not touch.

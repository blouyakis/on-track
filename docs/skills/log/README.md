# `/log`: from v1 to v2

Issue #71. `/log` turns a pasted Slack thread into entries in `docs/communication-log.md` and, for a standup, a file in `docs/sprints/sprint-N/standups/`. v1 could only append. v2 can also correct an existing entry, within fixed limits. This page says where the two versions are, why v2 was needed, and what it changes.

## Where everything is

| What | Where |
| --- | --- |
| v2, the version Claude Code loads | `.claude/skills/log/SKILL.md` |
| v1, kept byte for byte from commit `d0ccf81` | `.claude/skills/log/versions/v1.md` |
| Session logs from v1 runs | `first-run-session.txt`, `second-run-session.txt`, `third-run-session.txt`, `entries-18-20-session.txt`, `entries-24-26-session.txt` in this folder |
| Session log from the first v2 run, a real correction | `correction-run-session.txt` in this folder |
| Session log from the second v2 run, the first to remove a standup file | `fix-27-session.txt` in this folder |
| Session log from a v2 run that adds entries | `entries-30-33-session.txt` in this folder |

`git diff d0ccf81 HEAD -- .claude/skills/log/SKILL.md` shows the change from v1 to v2 line by line.

## Why v2: entry 23

PR #65 logged Ziye's Nov 25 01:50 message as entry 23, with the type Review. Barbara asked whether it was meant as a standup, Ziye confirmed that it was, and entry 23 had to become a Standup with its own standup file (entry 25 records the decision). v1's first hard rule was "Append only", so a rerun of `/log` could not change the entry. Barbara edited the heading and the Topics line by hand and added `docs/sprints/sprint-1/standups/2026-11-25-ziye.md`, as a one-off exception (commit `6e1c200`). Entry 23 had not been merged yet then. An entry that is already on `main` has the same problem, and a hand edit gets none of the checks and none of the approval step that `/log` gives a new entry.

## What v2 changes

| v1 | v2 |
| --- | --- |
| Hard rule 1, "Append only": never edit an existing entry. | Hard rule 1 lists what may change (Type, Time, Format, Topics, Decisions, Action items, Notes, and the entry's own standup file) and what may not (the entry's number and Date, the order, deleting, merging or splitting entries, entries the user did not name, other entries' standup files, the text above `## Log`). A wrong Date or number is fixed by hand. |
| One mode: a pasted thread. | Step 0 picks a mode. `/log fix N: <what to change>` corrects entry N. In append mode, when a thread decides that an existing entry should change, `/log` asks whether to make that correction in the same run. |
| No way to keep a standup file in step with a changed entry. | Step C3 creates the file when an entry becomes a Standup, removes it when it stops being one, and rewrites or renames it when its fields change. It never touches another entry's file. |
| Approval showed the new entries only. | Every change to an existing entry or standup file is shown as a before/after `diff` block, and nothing is written before an explicit yes (hard rule 6, step C5). |
| No check of where an entry lives. | Step C4 runs `git fetch origin main` and looks for the entry on `main`. If it is there, the approval step says so, so the PR description can mention the correction. |
| Writes only by appending. | Step C6 edits only the approved lines, writes standup files with the Write tool, removes a file with one `rm` per file so the permission prompt asks first, and shows `git diff`. `allowed-tools` adds only three exact commands: `git fetch origin main`, `git show origin/main:docs/communication-log.md` and `git diff -- docs/communication-log.md docs/sprints/`. No wildcard, so a flag such as `--output` cannot be added without a permission prompt. |

## What did not change

- Steps 1 to 10 for new entries, including the questions asked before drafting and the standup rules. They only gain pointers to the correction steps (steps 2, 8, 9 and 10).
- Hard rules 2 to 6: no guessing, nothing invented, decided is not proposed, project information only, approval before writing, no commit. Rule 3 now also accepts the user's request as the source of a correction, and rule 6 asks for a before/after diff of every change.
- Entries are never renumbered, reordered or deleted, and another entry's standup file is never overwritten or removed.

## The first real correction (Nov 29)

`correction-run-session.txt` is the full session. Ziye ran it in this worktree on Nov 29, on a real Slack thread: Barbara's 1:39 AM PT message and Ziye's 1:58 PM PT reply.

- **The mistake was deliberate.** The messages and every fact in the entries are real. To give v2 a real correction to make, Ziye answered `/log`'s standup question with "no" on purpose. `/log` first merged both messages into one Review entry. Ziye asked for two separate entries instead, and they were written as entry 27 (Type Review) and entry 28 (Type Async update), with no standup files.
- **The correction.** `/log fix 27, 28` changed both Types to Standup and created `docs/sprints/sprint-1/standups/2026-11-29-barbara.md` and `2026-11-29-ziye.md`, each copying its entry word for word. On Ziye's request it also reworded both Topics lines to start with "Barbara's standup:" and "Ziye's standup:", like the other standups. It showed every change as a `diff`, flagged wording that no longer fit, said the entries were only on this branch and not on `main`, and wrote nothing before each explicit yes. No number, Date or other entry changed.
- **Where the entries are.** The corrected entries and their standup files are in their own PR for #19 (PR #76), not in this one, so this PR stays about the skill.
- **Not shown by this run:** the "already on `main`" notice, because both entries were new, and removing or renaming a standup file.

## The second correction (Nov 30): removing a standup file

`fix-27-session.txt` is the full session. Ziye ran `/log fix 27` on PR #76's branch on Nov 30, after Barbara's review of PR #76 said her 1:39 AM PT message was a review hand-off, not a standup.

- **The correction.** Entry 27 went back to Type Review, and its Topics line lost "Barbara's standup:". Entry 28 and `docs/sprints/sprint-1/standups/2026-11-29-ziye.md` now say "replies to Barbara's review (entry 27)". Entry 29 stayed as it is.
- **Removing a standup file.** `docs/sprints/sprint-1/standups/2026-11-29-barbara.md` was removed with one `rm`, after the approval step showed its full content. This is the case the first run did not cover. `/log` checked that it was Barbara's only file for Nov 29, so no `-2` or `-3` suffix was affected.
- **Checks.** It showed every change as a `diff`, fetched `origin/main` and said entries 27 to 29 are not on `main` yet, and wrote nothing before an explicit yes. It left the PR title and description to the user, since `/log` does not edit PRs.
- **Still not shown:** the "already on `main`" notice and renaming a standup file.
## A v2 run that adds entries (Nov 30)

`entries-30-33-session.txt` is the full session. Barbara ran v2 on Nov 30 on a Slack thread of four messages: Ziye's Nov 29 standup and three of Barbara's messages from Nov 30. It ended in PR #80, with entries 30 to 33 and one standup file.

- **It skipped what was already logged.** Ziye's message was entry 29 on open PR #76, so `/log` asked, and it was left out.
- **It caught a numbering clash before writing.** The branch it started on ended at entry 26, but PR #76 already held entries 27 to 29. `/log` asked where the new entries should go, and they were written from 30 on a branch that contains PR #76.
- **It did not make a correction it was not asked for.** One of Barbara's messages asks for entry 27 to go back to Review. `/log` asked whether to draft that correction in the same run, as step 0 says, and the answer was no, because Ziye makes it on PR #76.
- **It split one message into two entries,** a Standup and a Review, and showed the draft before writing anything.

## What v2 still does not cover

- **The order of same-day standup files.** If a correction removes a file, the `-2` and `-3` suffixes of that day's other files stay as they are, and `/log` only points it out.

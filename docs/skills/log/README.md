# `/log`: from v1 to v2

Issue #71. `/log` turns a pasted Slack thread into entries in `docs/communication-log.md` and, for a standup, a file in `docs/sprints/sprint-N/standups/`. v1 could only append. v2 can also correct an existing entry, within fixed limits. This page says where the two versions are, why v2 was needed, and what it changes.

## Where everything is

| What | Where |
| --- | --- |
| v2, the version Claude Code loads | `.claude/skills/log/SKILL.md` |
| v1, kept byte for byte from commit `d0ccf81` | `.claude/skills/log/versions/v1.md` |
| Session logs from v1 runs | `first-run-session.txt`, `second-run-session.txt`, `third-run-session.txt`, `entries-18-20-session.txt` in this folder |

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

## What v2 still does not cover

- **v2 has not been used on a real correction yet; this evidence is pending a human run.** The skill can only be started by a person (`disable-model-invocation: true`) and needs a person to answer its approval step. The plan is to log two real messages, the first written with a mistake, and then correct it with `/log fix N`. The session log will be saved in this folder.
- **The order of same-day standup files.** If a correction removes a file, the `-2` and `-3` suffixes of that day's other files stay as they are, and `/log` only points it out.

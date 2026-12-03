# `/log` v1 to v2

Ziye Huang · HW5 Part 1 · Issue #90

`/log` is my custom skill. It turns a pasted Slack thread into new entries in `docs/communication-log.md` and, for a standup, a file in `docs/sprints/sprint-N/standups/`. This page says where the two versions are, why the numbering looks the way it does, what changed from v1 to v2, and which real runs show each version at work. The longer team write-up is [`docs/skills/log/README.md`](../../skills/log/README.md).

## The two versions

| Version | File | Metadata |
| --- | --- | --- |
| v1 | [`.claude/skills/log/versions/v1.md`](../../../.claude/skills/log/versions/v1.md), a byte-for-byte copy of `SKILL.md` as of commit `d0ccf81` | `name: log`, a `description`, `disable-model-invocation: true`, `allowed-tools` with read-only `gh`, `ls` and `git status` |
| v2 | [`.claude/skills/log/SKILL.md`](../../../.claude/skills/log/SKILL.md), the version Claude Code loads | `name: log`, a `description` that adds "Also corrects an existing entry's Type, fields and standup file when asked", the `fix N` argument hint, and three more exact `git` commands in `allowed-tools` |

`git diff d0ccf81 HEAD -- .claude/skills/log/SKILL.md` shows the change from v1 to v2 line by line.

## How the versions are numbered

"v1" here is the skill as it was merged in PR #54 (issue #50). Inside that PR the skill already went through four iterations, and the PR description calls them v1 to v4. Each fix after the first came from a real run on the same Nov 21 evening Slack thread:

| In-PR iteration | Commit | What changed, and the run that prompted it |
| --- | --- | --- |
| first draft | `571efd8`, `88fa02d` | The first version, then a self-review (confirm Today/Yesterday dates, describe every type, split discussion from standups). |
| second | `ae06937` | From [`first-run-session.txt`](../../skills/log/first-run-session.txt): record only what is new, ask about overlap with existing entries as its own question before drafting, and write with the Edit and Write tools instead of `cat >>`. That run produced entry 13. |
| third | `2b43a0c` | From [`second-run-session.txt`](../../skills/log/second-run-session.txt): name the entry that actually records each overlapping part, and recommend skipping when nothing is new. In that run `/log` saw that entry 13 already covered the thread and added nothing. |
| fourth | `d0ccf81` | Nothing in the log defines a standup, and a status update looks like one. From [`third-run-session.txt`](../../skills/log/third-run-session.txt): a post labeled "Standup" is one, and an unlabeled post that looks like a standup is asked about, so the user decides. |

The merged result of those four iterations, commit `d0ccf81`, is what `versions/v1.md` keeps. So for HW5, v1 means "the skill as first merged", and v2 is the next version after real use on later threads.

Two more v1 runs were Barbara's, not mine: [`entries-18-20-session.txt`](../../skills/log/entries-18-20-session.txt) (PR #62) and [`entries-24-26-session.txt`](../../skills/log/entries-24-26-session.txt) (PR #65).

## Why v2: entry 23

The run that showed v1's limit was Barbara's, in PR #65. Entry 23 logged my Nov 25 01:50 message as a Review. I had meant it as a standup, so in review I asked for it to become a Standup with its own standup file. v1's first hard rule was "Append only", so `/log` could not change an entry that already existed. Barbara made the change by hand as a one-off exception (commit `6e1c200`, adding `docs/sprints/sprint-1/standups/2026-11-25-ziye.md`); her session is [`entries-24-26-session.txt`](../../skills/log/entries-24-26-session.txt).

That worked because entry 23 was not merged yet. But a hand edit gets none of the checks and none of the approval step that `/log` gives a new entry, and an entry already on `main` has the same problem. So I opened #71 and wrote v2 in PR #75.

## What v2 changes

- **Correction mode.** `/log fix N: <what to change>` corrects entry N (step 0, steps C1 to C6). In append mode, when a thread decides that an existing entry should change, `/log` asks whether to make that correction in the same run.
- **Hard rule 1** went from "Append only" to "Append, or correct only what may change". It may change the Type, Time, Format, Topics, Decisions, Action items, Notes and the entry's own standup file. It may not change the entry's number or Date, the order of entries, any entry the user did not name, another entry's standup file, or the text above `## Log`. It never deletes, merges or splits entries.
- **Standup files follow the entry.** Step C3 creates the file when an entry becomes a Standup, removes it when it stops being one, and rewrites or renames it when its fields change.
- **Before/after diffs.** Every change to an existing entry or standup file is shown as a `diff` block, and nothing is written before an explicit yes.
- **Where the entry lives.** Step C4 runs `git fetch origin main` and looks for the entry on `main`, so the approval step can say whether the correction touches merged history.
- **Narrow permissions.** `allowed-tools` adds only three exact commands, with no wildcard. A standup file is removed with one `rm`, which is not pre-allowed, so the permission prompt asks first.

Appending new entries works as in v1. Steps 1 to 10 only gain pointers to the correction steps.

## v2 on real tasks

| Run | Session log | What it shows |
| --- | --- | --- |
| First correction, Nov 29 (PR #75) | [`correction-run-session.txt`](../../skills/log/correction-run-session.txt) | On a real thread, I logged Barbara's 1:39 AM PT message and my 1:58 PM PT reply as entries 27 (Review) and 28 (Async update), answering the standup question "no" on purpose so v2 had something real to correct. `/log fix 27, 28` then changed both to Standup, created both standup files, reworded the Topics lines, showed each change as a diff, said the entries were not on `main`, and wrote nothing before each yes. |
| Second correction, Nov 30 (PR #76) | [`fix-27-session.txt`](../../skills/log/fix-27-session.txt) | After Barbara's review said her message was a review hand-off, not a standup, `/log fix 27` turned entry 27 back into a Review and removed `docs/sprints/sprint-1/standups/2026-11-29-barbara.md` with one `rm`, after showing its full content. This is the first run that removes a standup file. |

Barbara also ran v2 to add entries 30 to 33 ([`entries-30-33-session.txt`](../../skills/log/entries-30-33-session.txt), PR #80). It caught a clash with entry numbers in my open PR #76 before writing.

## What v2 still does not cover

- No real run has shown the "already on `main`" notice, or renaming a standup file. Both are only in the skill's text.
- When a correction removes a standup file, the `-2` and `-3` suffixes of that day's other files stay as they are; `/log` only points it out.

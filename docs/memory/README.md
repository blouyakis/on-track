# Auto-memory evidence (issue #40)

Claude Code keeps an auto-memory for each project: one Markdown file per fact, plus an index, `MEMORY.md`, that it loads at the start of every session. For this repo the files live outside the repository, in `~/.claude/projects/<project folder>/memory/`. Nothing in them is committed except the copies saved here as evidence.

## What we use it for

Reminders and decisions that must last past the end of a session but do not belong in `CLAUDE.md`, because they are about the current work, not about how the project is built. For example:

- **Feedback:** "When the communication log is updated, remind Barbara to add the matching OnTrack entries in the same sitting" (saved Dec 8, at Barbara's request). It keeps the log and OnTrack in step, as #30 requires.
- **Project state:** "After PR #119 merges, put the `on-track-deploy` worktree back on `origin/main`" (saved Dec 8, after the #119 migration push). It survives if the session ends before the merge.

Project rules, commands and architecture stay in `CLAUDE.md`, which is reviewed in a PR. Memory is for what only matters until the work is done.

## Files in this folder

- `auto-memory-files.png`: a screenshot of a Terminal window listing and printing the memory folder on Dec 8. Claude Code opened the window and took the screenshot; the title bar, which shows the home folder name, is cropped off.
- `auto-memory-2026-12-08.txt`: the same listing as text, so it can be searched and diffed. The home folder name in the path is replaced with `<user>`.

Each memory file has front matter: a `name`, a one-line `description` that Claude Code uses to decide when the memory is relevant, and a `type` (`feedback` or `project` here). Claude Code adds the session it came from and when it was last changed.

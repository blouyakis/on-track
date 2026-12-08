# OnTrack blog post outline (#42)

Dec 8, 2026 · Barbara

## What the post has to do

One published post, written by both of us, about building OnTrack with Claude Code: what worked, what did not, and what we would change (issue #42).

- **Assignment:** deliverable 4 of 7, "Technical blog post (pair effort, published on Medium, dev.to, or similar)". It counts toward Documentation & Demo (15 points). The top band asks for a "published blog post with AI workflow insights".
- **Issue #42 acceptance criteria:** Barbara writes the draft; Ziye edits it; it covers specific AI workflow insights (what worked, what did not, what we would change); it is published; the link is in the README and ready for the showcase form.
- **Split:** Barbara drafts from this outline; Ziye edits and adds her sections (Playwright MCP, parallel worktrees, the coordinator idea). Both names go on the byline.
- **Length:** about 1,500 to 2,000 words, a 7 to 9 minute read.
- **Where:** dev.to (Markdown, code blocks and a canonical link work well). Medium is the fallback.

## Title and angle

**Angle:** Claude Code wrote most of OnTrack's code; what made it trustworthy was the setup around it: rules it reads, hooks it cannot skip, skills that stop for approval, and two humans reviewing every pull request.

Title options:

1. **Two humans, one Claude: building a team app with guardrails, not just prompts**
2. **What three weeks of pair programming with Claude Code taught us about trust**
3. **The repo is the prompt: how we set up Claude Code for a two-person project**
4. **847 tests, 0 pushes to main: the Claude Code setup behind OnTrack**

Recommended: 1, with 4 as the subtitle. The numbers in 4 must be re-checked on the day the post is published.

## Outline of the post

Nine sections. Each line is the point the section makes; the indented lines are what backs it up.

1. **Opening: what OnTrack is and why we built it** (Barbara, ~150 words)
   - A shared contribution log: who did what, when, for how long, and what was decided. Overseers see a per-contributor summary; anyone on a project downloads PDF reports.
   - Two people, Nov 17 to Dec 15, Next.js 16 + Supabase + Vercel. We used OnTrack to log our own project.
   - End with the claim: Claude wrote most of the code; the setup is what let us trust it.
2. **The repo is the prompt: CLAUDE.md and the PRD** (Barbara)
   - CLAUDE.md imports the PRD, whose "Rules the logic must enforce" are the test targets. It grew through both sprints instead of being written once.
   - Rules that mattered: pure functions in `src/lib/`, access enforced twice, never trust a role or id from the client.
   - A picture of the whole setup goes here (see "Evidence to link").
3. **Guardrails Claude cannot skip: hooks** (Barbara)
   - The guard blocks env files, pushes to `main` and force pushes; Prettier runs after every edit; tests run when Claude stops.
   - Honest part: the guard matches strings, so it has false positives (a commit message naming an env file) and gaps.
4. **Skills that stop and ask: /add-feature, /log, /open-pr** (Barbara)
   - `/add-feature` took issues to PRs as red, green and refactor commits; v2 was rewritten from what two real runs got wrong.
   - `/log` turned Slack threads into the communication log; `/open-pr` came out of our own retrospective.
   - The pattern: every skill shows its work and waits for a yes before it writes or pushes.
5. **Access control, twice: pure functions and Row Level Security** (Barbara)
   - The visibility rules are unit-tested functions; Postgres RLS enforces the same rules; pgTAP tests show non-members being refused.
   - Story: removing a member changed one database function, `private.project_role()`, and every policy followed.
6. **A second pair of eyes that is also Claude: the security reviewer and the AI review** (both)
   - The security-reviewer sub-agent found that a leaked invite code could not be recovered from, which became a feature (#81).
   - Lesson: it reviews only what it is shown; on one PR a later commit was not covered until the AI review flagged it.
7. **Parallel work: worktrees and the Playwright MCP** (Ziye)
   - Two features built in parallel worktrees and merged the same day without conflicts.
   - Worktrees isolate code, not the database: both shared one local Supabase stack.
   - Playwright MCP let Claude check the running app and caught a future-dated entry the rules missed.
8. **What did not work** (both): the list in "Insights the post must carry" below.
9. **What we would change, and closing** (both, ~200 words)
   - The three changes from "Insights the post must carry", then a one-paragraph takeaway for a reader starting their own project.

## Insights the post must carry

These are the AI-workflow insights the rubric asks for. Each one comes from something that happened, with its source.

| Insight | Kind | Source |
| --- | --- | --- |
| Rules in CLAUDE.md work best when a hook or a check enforces them too; a rule only in prose gets skipped. | Worked | `.claude/hooks/`, `docs/hooks/` |
| A skill that stops twice for approval (after the plan, before the push) kept us reviewing instead of rubber-stamping. | Worked | `docs/skills/add-feature/README.md` |
| Real runs, not the first draft, made the skills good: `/add-feature` v2 and `/log` v2 both came from failures in use. | Worked | `docs/skills/*/README.md`, Sprint 1 retro |
| Business rules as pure functions made TDD with Claude easy: 847 tests on Dec 6, up from 427 on Nov 30. | Worked | Sprint 1 retro |
| Deploying a week early surfaced what only production shows: email confirmation, hosted migrations. | Worked | Sprint 1 retro |
| An AI reviewer only checks what it is shown; a commit added after its run went unreviewed until the AI review caught the gap. | Did not work | PR #118 |
| CI did not run the database tests, so the reviewer ran them by hand; one run showed a migration relied on grants it did not restate. | Did not work | PR #119 review |
| Steps that live only in our heads (pushing migrations, moving board cards, ticking criteria) slipped until a skill or a memory held them. | Did not work | Sprint 1 retro, `/open-pr` |
| Where a session starts decides what it knows: outside the repo, the skills and memory do not load. | Did not work | Sprint 1 retro, `docs/memory/` |
| Worktrees isolate code but not the local database. | Did not work | Ziye's retro notes |
| The AI review stopped when the console credit ran out, and nothing alerted us. | Did not work | Sprint 1 retro |
| Turn every repeated manual step into a skill or a check on day one, not after it fails twice. | Would change | `/open-pr` (#116) |
| Run the database tests in CI. | Would change | Open follow-up from #104 |
| A coordinator session that hands out ports and test order to worktree sessions. | Would change | Ziye's retro notes |

## Evidence to link

The repo is public, so the post links straight to these. Each link goes in the section shown.

| What | Link | Post section |
| --- | --- | --- |
| The app in production | [on-track-gamma-two.vercel.app](https://on-track-gamma-two.vercel.app) | 1 |
| The repo and README (architecture diagram) | [blouyakis/on-track](https://github.com/blouyakis/on-track) | 1, 2 |
| CLAUDE.md | [CLAUDE.md](https://github.com/blouyakis/on-track/blob/main/CLAUDE.md) | 2 |
| The PRD and its rules | [docs/PRD.md](https://github.com/blouyakis/on-track/blob/main/docs/PRD.md) | 2, 5 |
| Hooks and their evidence | [.claude/hooks](https://github.com/blouyakis/on-track/tree/main/.claude/hooks), [docs/hooks](https://github.com/blouyakis/on-track/tree/main/docs/hooks) | 3 |
| `/add-feature` v1 to v2 | [docs/skills/add-feature](https://github.com/blouyakis/on-track/tree/main/docs/skills/add-feature) | 4 |
| `/log` v1 to v2 | [docs/skills/log](https://github.com/blouyakis/on-track/tree/main/docs/skills/log) | 4 |
| `/open-pr` and its first run | PR [#123](https://github.com/blouyakis/on-track/pull/123) | 4, 9 |
| Remove a member: `project_role()` and pgTAP tests | PR [#119](https://github.com/blouyakis/on-track/pull/119) | 5 |
| Security reviewer runs | [docs/agents](https://github.com/blouyakis/on-track/tree/main/docs/agents) | 6 |
| Parallel worktrees for #33 and #34 | [docs/worktrees](https://github.com/blouyakis/on-track/tree/main/docs/worktrees) | 7 |
| Sprint 1 retrospective | [retrospective.md](https://github.com/blouyakis/on-track/blob/main/docs/sprints/sprint-1/retrospective.md) | 8, 9 |

**Pictures to make:** a diagram of the setup (CLAUDE.md, hooks, skills, sub-agent, MCP, CI, the two of us) for section 2; one screenshot of the app as an overseer; the OnTrack summary report PDF from our own project.

PRs #119 and #123 are still open on Dec 8. Their links work either way; check they are merged before publishing.

## Questions for Ziye and next steps

The draft is due Dec 12 so Ziye has two days to edit before the post goes live on Dec 14.

Questions for Ziye:

- Will you write section 7 (worktrees and the Playwright MCP) yourself, or edit Barbara's draft of it?
- dev.to under one account with both names, or each on our own?
- Should the post mention #48 (the project digest), or only what has shipped by the time it goes live?

Next steps:

- [ ] Barbara: write the full draft from this outline, by Dec 12
- [ ] Barbara: draw the setup diagram for section 2
- [ ] Ziye: edit the draft and write or revise section 7, by Dec 13
- [ ] Both: re-check every number and link on publishing day
- [ ] Barbara: publish, add the link to the README (#42), and save it for the showcase form (#45), by Dec 14

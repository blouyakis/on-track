# OnTrack blog post outline (#42)

Dec 8, 2026 · Barbara

## What the post has to do

One published post, written by both of us, about building OnTrack with Claude Code: what worked, what did not, and what we would change (issue #42).

- **Assignment:** deliverable 4 of 7, "Technical blog post (pair effort, published on Medium, dev.to, or similar)". It counts toward Documentation & Demo (15 points). The top band asks for a "published blog post with AI workflow insights".
- **Issue #42 acceptance criteria:** Barbara writes the draft; Ziye edits it; it covers specific AI workflow insights (what worked, what did not, what we would change); it is published; the link is in the README and ready for the showcase form.
- **Split:** Barbara drafts from this outline; Ziye edits and adds her sections (Playwright MCP, parallel worktrees, the coordinator). Both names go on the byline.
- **Length:** about 1,500 to 2,000 words, a 7 to 9 minute read. That is room for about a dozen insights in the body; the rest go in a short list that links to the retrospective.
- **Where:** dev.to (Markdown, code blocks and a canonical link work well). Medium is the fallback.

## Title and angle

**Angle:** Claude Code wrote most of OnTrack's code; what made it trustworthy was the setup around it: rules it reads, hooks that run whether or not it remembers, skills that stop for approval, and the other partner reviewing every pull request.

Title options:

1. **Two humans, one Claude: building a team app with guardrails, not just prompts**
2. **What four weeks of pair programming with Claude Code taught us about trust**
3. **The repo is the prompt: how we set up Claude Code for a two-person project**
4. **847 tests, every change through a reviewed pull request: the Claude Code setup behind OnTrack**

Recommended: 1, with 4 as the subtitle. The numbers in 4 must be re-checked on the day the post is published. Do not write "0 pushes to main": the nine setup commits on Nov 18 went straight to `main`, before the first pull request.

## Outline of the post

Ten sections. Each line is the point the section makes; the indented lines are what backs it up.

1. **Opening: what OnTrack is and why we built it** (Barbara, ~150 words)
   - A shared contribution log: who did what, when, for how long, and what was decided. Overseers see a per-contributor summary; anyone on a project downloads PDF reports.
   - Two people, Nov 17 to Dec 15, Next.js 16 + Supabase + Vercel. We used OnTrack to log our own project.
   - End with the claim: Claude wrote most of the code; the setup is what let us trust it. Back "most" with the AI-disclosure percentages from the pull requests.
2. **The repo is the prompt: CLAUDE.md and the PRD** (Barbara, ~200 words)
   - CLAUDE.md imports the PRD, whose "Rules the logic must enforce" are the test targets. It grew through both sprints instead of being written once (14 commits by Dec 2).
   - Rules that mattered: pure functions in `src/lib/`, access enforced twice, never trust a role or id from the client.
   - A picture of the whole setup goes here (see "Evidence to link").
3. **Guardrails that do not depend on Claude remembering: hooks** (Barbara, ~200 words)
   - The guard blocks env files, pushes to `main` and force pushes; Prettier runs after every edit; tests run when Claude stops.
   - Honest part: the guard matches strings, so it has false positives (a commit message naming an env file) and gaps (variables, scripts, obfuscated commands).
4. **Skills that stop and ask: /add-feature, /log, /open-pr** (Barbara, ~250 words)
   - `/add-feature` took four issues (#20 to #23) to PRs as red, green and refactor commits; v2 was rewritten from what two real runs got wrong.
   - `/log` turned Slack threads into the communication log; `/open-pr` came out of our own retrospective.
   - The pattern: every skill shows its work and waits for a yes before it writes or pushes.
5. **Access control, twice: pure functions and Row Level Security** (Barbara, ~200 words)
   - The visibility rules are unit-tested functions; Postgres RLS enforces the same rules; pgTAP tests show non-members being refused.
   - Story: removing a member changed one database function, `private.project_role()`, and every policy followed with no policy edited.
6. **A second pair of eyes that is also Claude: the security reviewer and the AI review** (both, ~250 words)
   - The security-reviewer sub-agent found that a leaked invite code could not be recovered from, which became a feature (#81).
   - On #81's own PR it found that only the database knew about removed members; the server code did not check. "Enforced twice" was enforced once until it was fixed.
   - Lesson: it reviews only what it is shown. On PR #118 the planned-hours commits came after its run; the AI review in CI flagged the gap, and the reviewer ran again.
7. **Parallel work: worktrees, a coordinator and the Playwright MCP** (Ziye, ~350 words)
   - Two features (#33, #34) built in parallel worktrees, created and run from Orca, and merged the same day without conflicts.
   - Worktrees isolate code, not the database: both shared one local Supabase stack and competed for its ports, which Ziye at first sorted out by hand.
   - The coordinator: one Orca session starts a worker per issue with no open dependencies, gives each the same plan, implement, review and fix steps, and sorts out ports and test runs between them. By Ziye's estimate, at least two to three times faster. Review still gates every merge.
   - Playwright MCP let Claude check the running app. It showed the app accepting a future date: the PRD had the rule, but it was not built yet, so the unit tests were green. The rule shipped in #73.
8. **An AI feature inside the app: the project digest** (Ziye, ~200 words)
   - The digest (#48, PR #132): any member gets a short summary of the last 7 days, written by Claude Haiku 5.5 through the Claude Agent SDK.
   - Choose the model for the job: a summary of structured entries does not need a large model, so Haiku balances cost and quality.
   - Most of the work was taking things away: no tools, no MCP servers, no settings, one turn. Private data kept out where we could: no emails or link field, entry text only for the last 7 days, each member sent under a random alias (M-K7Q2PX) that the server swaps back for the member's email. "Member 1", "Member 2" failed in review: a typed "Member 2" would get a teammate's email address (#137). Entry text still goes as written; the README says so.
9. **What did not work** (both, ~250 words): the "did not work" rows marked 9 in "Insights the post must carry", then the short list.
10. **What we would change, and closing** (both, ~200 words)
   - The two changes from "Insights the post must carry", then a one-paragraph takeaway for a reader starting their own project.

## Insights the post must carry

These are the AI-workflow insights the rubric asks for. Each one comes from something that happened, with its source. "Where" is the post section; "list" means one line in the closing list of section 9, with a link.

| Insight | Kind | Source | Where |
| --- | --- | --- | --- |
| Rules in CLAUDE.md work best when a hook or a check enforces them too; a rule only in prose gets skipped. | Worked | `.claude/hooks/`, `docs/hooks/` | 3 |
| A skill that stops twice for approval (after the plan, before the push) kept us reviewing instead of rubber-stamping. | Worked | `docs/skills/add-feature/README.md` | 4 |
| Real runs, not the first draft, made the skills good: `/add-feature` v2 and `/log` v2 both came from failures in use. | Worked | `docs/skills/*/README.md`, Sprint 1 retro | 4 |
| Business rules as pure functions made TDD with Claude easy: 847 tests on Dec 6, up from 427 on Nov 30. | Worked | Sprint 1 retro | 5 |
| Deploying on Nov 30, a week before Sprint 1 ended, surfaced what only production shows: email confirmation, hosted migrations. | Worked | Sprint 1 retro | list |
| Choose the model for the job: a short summary of structured entries runs on Haiku, the small, cheap model. | Worked | PR #132 (#48) | 8 |
| With an AI feature, most of the work is taking things away: no tools, no settings, and private data kept out where we could. | Worked | PR #132, `src/app/digest-agent.ts`; #137 (PR #140) | 8 |
| An AI reviewer only checks what it is shown; commits added after its run went unreviewed until the AI review caught the gap. | Did not work | PR #118 (AI review, Dec 7) | 6 |
| A rule can hold in one layer and be missing in the other: only the database kept removed members out until the reviewer noticed. | Did not work | PR #119, `docs/agents/security-reviewer-pr-119.md` | 6 |
| Worktrees isolate code but not the local database. | Did not work | Ziye's retro notes | 7 |
| CI did not run the database tests, so the reviewer ran all 135 by hand; one run showed a migration relied on grants it did not restate. | Did not work | PR #119 review | 9 |
| Steps that live only in our heads (pushing migrations, moving board cards, ticking criteria) slipped until a skill or a memory held them. | Did not work | Sprint 1 retro, `/open-pr` | 9 |
| The AI review failed for a day when the console credit ran out, and a `@claude review` comment did not clear the failed check; re-running the job did. | Did not work | Sprint 1 retro | 9 |
| We built a log tool and still back-filled about 90 entries in two days. The tool does not make the habit. | Did not work | Sprint 1 retro | 9 |
| Where a session starts decides what it knows: started outside the repo, it did not load the skills; on an old branch, it loaded an old `/log`. | Did not work | Sprint 1 retro | list |
| A required check can fail for a reason neither of us caused: a dev-only advisory blocked every merge for a day and a half. | Did not work | Sprint 1 retro (#88, #89) | list |
| Turn every repeated manual step into a skill or a check on day one, not after it fails twice. | Would change | `/open-pr` (#116) | 10 |
| Run the database tests in CI. | Would change | Open follow-up from #104 | 10 |

## Evidence to link

The repo is public, so the post links straight to these. Each link goes in the section shown. "On main" is the state on Dec 9.

| What | Link | Post section | On main |
| --- | --- | --- | --- |
| The app in production | [on-track-gamma-two.vercel.app](https://on-track-gamma-two.vercel.app) | 1 | yes |
| The repo and README (architecture diagram) | [blouyakis/on-track](https://github.com/blouyakis/on-track) | 1, 2 | yes |
| CLAUDE.md | [CLAUDE.md](https://github.com/blouyakis/on-track/blob/main/CLAUDE.md) | 2 | yes |
| The PRD and its rules | [docs/PRD.md](https://github.com/blouyakis/on-track/blob/main/docs/PRD.md) | 2, 5 | yes |
| Hooks and their evidence | [.claude/hooks](https://github.com/blouyakis/on-track/tree/main/.claude/hooks), [docs/hooks](https://github.com/blouyakis/on-track/tree/main/docs/hooks) | 3 | yes |
| `/add-feature` v1 to v2 | [docs/skills/add-feature](https://github.com/blouyakis/on-track/tree/main/docs/skills/add-feature) | 4 | yes |
| `/log` v1 to v2 | [docs/skills/log](https://github.com/blouyakis/on-track/tree/main/docs/skills/log) | 4 | yes |
| `/open-pr` and its first run | [docs/skills/open-pr](https://github.com/blouyakis/on-track/tree/main/docs/skills/open-pr), PR [#123](https://github.com/blouyakis/on-track/pull/123) | 4, 10 | yes |
| Remove a member: `project_role()` and pgTAP tests | PR [#119](https://github.com/blouyakis/on-track/pull/119) | 5, 6 | yes |
| Security reviewer runs | [docs/agents](https://github.com/blouyakis/on-track/tree/main/docs/agents) | 6 | yes |
| The AI review flagging the uncovered commits | PR [#118](https://github.com/blouyakis/on-track/pull/118) | 6 | yes |
| Parallel worktrees for #33 and #34 | [docs/worktrees](https://github.com/blouyakis/on-track/tree/main/docs/worktrees) | 7 | yes |
| Playwright MCP run | [docs/hw5](https://github.com/blouyakis/on-track/tree/main/docs/hw5) | 7 | yes |
| The project digest | Issue [#48](https://github.com/blouyakis/on-track/issues/48), PR [#132](https://github.com/blouyakis/on-track/pull/132) | 8 | yes |
| Sprint 1 retrospective | [retrospective.md](https://github.com/blouyakis/on-track/blob/main/docs/sprints/sprint-1/retrospective.md) | 9, 10 | yes |

`docs/memory/` is not linked: it arrives with PR #133 (#40). Link it only once that is merged.

**Pictures:** the setup diagram for section 2 is `docs/blog/setup-diagram.png`, drawn from `setup-diagram.svg`; upload the PNG to dev.to when publishing. Still to make: one screenshot of the app as an overseer; the OnTrack summary report PDF from our own project.

PRs #118, #119, #123 and #132 are all merged.

## Questions for Ziye and next steps

The draft is due Dec 12 so Ziye has two days to edit before the post goes live on Dec 14.

Questions for Ziye:

- ~~Will you write section 7 (worktrees and the Playwright MCP) yourself, or edit Barbara's draft of it?~~ Answered: Ziye edits Barbara's draft.
- ~~Should section 7 name Orca, since it created the worktrees and ran the sessions?~~ Answered: yes, name Orca.
- ~~dev.to under one account with both names, or each on our own?~~ Answered: one account, Barbara's, with both names.
- ~~Should the post mention #48 (the project digest), or only what has shipped by the time it goes live?~~ Answered: mention #48 only after it merges; Ziye will add it then. Added as section 8 on Dec 11.

Next steps:

- [x] Barbara: push `docs/40-claude-md-memory` and open its pull request (#133), so the memory evidence can be linked
- [x] Barbara: total the AI-disclosure percentages from the merged pull requests for the opening claim
- [x] Barbara: write the full draft from this outline, by Dec 12
- [x] Barbara: draw the setup diagram for section 2
- [x] Ziye: revise section 7
- [x] Ziye: add section 8 on the project digest (#48), once PR #132 merged
- [ ] Ziye: review the whole post once PR #124 is marked ready, by Dec 13
- [ ] Both: re-check every number and link on publishing day
- [ ] Barbara: publish, add the link to the README (#42), and save it for the showcase form (#45), by Dec 14

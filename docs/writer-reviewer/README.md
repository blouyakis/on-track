# Writer/reviewer pull requests

Evidence for the writer/reviewer pattern: one Claude Code session writes a pull request, and a separate session reviews it with the C.L.E.A.R. framework. Issue [#29](https://github.com/blouyakis/on-track/issues/29) covers the Sprint 1 PR, and [#38](https://github.com/blouyakis/on-track/issues/38) covers the Sprint 2 one.

## C.L.E.A.R.

From the Week 11 lecture (Claude Code extensibility):

| Part | Question | Check | AI-specific risk |
| --- | --- | --- | --- |
| **C**ontext | Does this code fit the project's architecture and conventions? | Fits conventions? Uses the right patterns? | AI may invent its own conventions. |
| **L**ogic | Is the business logic correct? Are edge cases handled? | Edge cases? Error handling? | AI often handles only the happy path. |
| **E**vidence | Are there tests? Do they actually verify the behavior? | Tests exist? Tests are meaningful? | AI writes tests that pass but don't verify behavior. |
| **A**rchitecture | Does it follow established patterns? Any new dependencies? | Follows patterns? No new deps? | AI adds unnecessary libraries. |
| **R**isk | Security issues? Performance concerns? Data exposure? | Injection? XSS? Auth checks? | AI code has about 1.57x more security issues. |

The pattern has four steps: write, review by a separate agent using C.L.E.A.R., revise, and human review.

## Sprint 1: PR #61 (issue #29)

- **Writer:** Barbara's Claude Code session, through the `/add-feature` skill, wrote PR [#61](https://github.com/blouyakis/on-track/pull/61) ([#20](https://github.com/blouyakis/on-track/issues/20), sign up, sign in and sign out). Its AI disclosure is in the PR description.
- **Reviewer:** Ziye ran a separate Claude Code session (Claude Opus 5.5). That session gave the review to an independent general-purpose sub-agent with the C.L.E.A.R. framework and the project rules, but none of its own conclusions. It then checked each finding against the code, kept four, and dropped two as too speculative, with the reasons.
- **Human review:** Ziye read every finding and asked for three revisions before posting: keep the sign-up enumeration point but soften it into a question about the hosted project ([#28](https://github.com/blouyakis/on-track/issues/28)), shorten the review, and post one overall comment instead of inline comments.
- **Posted review:** [approving review on #61](https://github.com/blouyakis/on-track/pull/61#pullrequestreview-6052903707), one comment with a heading per C.L.E.A.R. part. It raises three questions and one nit, all non-blocking.
- **Revision:** Barbara answered each point in [a reply on #61](https://github.com/blouyakis/on-track/pull/61#issuecomment-7178965054). Sign-out now ends only the current device's session (`scope: "local"`, commit [`b40a4f3`](https://github.com/blouyakis/on-track/commit/b40a4f3), with a test). The two hosted-project points, email confirmation for sign-up and a check of the project's signing keys for `getClaims()`, were added to [#28](https://github.com/blouyakis/on-track/issues/28). The matcher nit is deferred until other public files are added. PR #61 was then merged.

### Files

- [`pr-61-review-session.txt`](pr-61-review-session.txt): the reviewing session, exported with `/export`. It shows the prompt, the sub-agent call and its result, the verification, Ziye's three revision requests, and the posting.
- [`pr-61-sub-agent.txt`](pr-61-sub-agent.txt): the sub-agent's own run, rendered from its transcript: the prompt it was given, every command it ran, and the full report it handed back. Command output is cut to 400 characters.

Local paths are replaced with `<repo>`, `<scratchpad>` and `<session>`.

## Sprint 2: PR #111 (issue #38)

- **Writer:** a Claude Code session (Claude Opus 5.5) run by Ziye as a worker in its own git worktree wrote PR [#111](https://github.com/blouyakis/on-track/pull/111) ([#33](https://github.com/blouyakis/on-track/issues/33), the overseer dashboard with planned and logged hours). It was built test first, including a `security definer` database function, `set_planned_hours`, with 22 pgTAP tests. The worker ran `/code-review medium` and the security-reviewer sub-agent before the PR was opened, and Ziye chose which findings to fix. The worker's session log and the worktree evidence are in [`docs/worktrees/`](../worktrees/). Its AI disclosure is in the PR description.
- **Reviewer:** Barbara ran a separate Claude Code session (Claude Opus 5.5), which had no part in writing the PR. It read the PR description, the migration, the server action, the dashboard, the seed and the issues the PR refers to, and scanned the two committed session logs for personal details. It reviewed PR [#110](https://github.com/blouyakis/on-track/pull/110) (#34, the PDF reports, built in parallel) in the same session.
- **Human review:** the session did not post anything until Barbara had answered the four questions the PR raised: the 1000-entry limit (#112) stays a known issue; teammates keep read access to planned hours, with no issue opened; #111 is the writer/reviewer PR; and she agreed with Ziye's three answers on #81. The answers went into the review's "Decisions for Barbara" section.
- **Posted review:** [approving review on #111](https://github.com/blouyakis/on-track/pull/111#pullrequestreview-6213451981), one comment with a heading per C.L.E.A.R. part and a Conventional Comments label on each finding. It has no blocking findings: one nitpick (the migration's comment says every refusal returns `false`, while a signed-out caller gets an error) and two notes (the "not removed" condition #81 will need, and the migration push after merge). The review of #110 is [here](https://github.com/blouyakis/on-track/pull/110#pullrequestreview-6213452107).
- **Revision:** nothing blocking was found, so no change was asked for before merging. The revision step happened on the writer's side, before the PR was opened: six fixes from `/code-review medium`, each with its own commit and test, listed in the PR description. Barbara merged #111 on Dec 6 and pushed its migration to the hosted database right after.

### Files

- [`pr-111-review-session.txt`](pr-111-review-session.txt): the reviewing session, exported with `/export`, from the request to the posted reviews. It shows Ziye's message, what the session checked, Barbara's four answers, and the summary after posting. One personal phrase in Ziye's message was removed.
- [`pr-111-review-calls.md`](pr-111-review-calls.md): the session's tool calls in order, rendered from its raw transcript, because the export collapses them. The commands are shown in full and their output is left out. The last call posts both reviews; their full text is in it.

# Worktree evidence: #33 Overseer dashboard

Project 3 asks for at least two features developed in parallel with git worktrees. #33 (Overseer dashboard: planned and logged hours) and #34 (PDF reports) were built at the same time, each in its own worktree on its own branch, both starting from `main` at `de767a2`. The #34 evidence is in `docs/worktrees/34-pdf-reports.md`.

## How the worktree was made

The worktree was created by Orca, the multi-agent IDE we used to run the sessions, not by typing `git worktree add` by hand. Orca checked it out at `~/orca/workspaces/on-track/feature-33-overseer-dashboard` on a branch named `SeraphimHuang/feature-33-overseer-dashboard`. The first step in the session renamed the branch to the repo's naming rule:

```
$ git branch -m feature/33-overseer-dashboard
```

Before the rename, `HEAD` and `origin/main` were both `de767a228535f494c6fed6198bc5368981b91c2f` (checked after a `git fetch`), so the branch starts from the latest `main`.

Home directory paths are shown as `~`.

## At the start (Dec 5, 2026)

```
$ git worktree list
~/Desktop/fall2026/cs6983/projects/project3/on-track      de767a2 [main]
~/orca/workspaces/on-track/chimaera                       a488408 [docs/107-prd-invite-codes-members]
~/orca/workspaces/on-track/encantado                      bd66ccc [wk/sprint2-planning-edits]
~/orca/workspaces/on-track/feature-33-overseer-dashboard  de767a2 [feature/33-overseer-dashboard]
~/orca/workspaces/on-track/feature-34-pdf-reports         de767a2 [feature/34-pdf-reports]
~/orca/workspaces/on-track/lungfish                       de767a2 [SeraphimHuang/research-readonly-repo-investigation]
~/orca/workspaces/on-track/tripodfish                     38729a3 [docs/107-roles-row]

$ git log --oneline -3
de767a2 Merge pull request #108 from blouyakis/docs/107-prd-invite-codes-members
0780610 Merge pull request #109 from blouyakis/docs/19-log-entries-42
38729a3 docs: list replacing the code and removing a Contributor in the Roles table
```

The #33 and #34 worktrees both sit on `de767a2`.

## When the implementation was done

```
$ git worktree list
~/Desktop/fall2026/cs6983/projects/project3/on-track      de767a2 [main]
~/orca/workspaces/on-track/chimaera                       a488408 [docs/107-prd-invite-codes-members]
~/orca/workspaces/on-track/encantado                      bd66ccc [wk/sprint2-planning-edits]
~/orca/workspaces/on-track/feature-33-overseer-dashboard  94768c7 [feature/33-overseer-dashboard]
~/orca/workspaces/on-track/feature-34-pdf-reports         4c36ec6 [feature/34-pdf-reports]
~/orca/workspaces/on-track/lungfish                       de767a2 [SeraphimHuang/research-readonly-repo-investigation]
~/orca/workspaces/on-track/tiamat                         de767a2 [SeraphimHuang/docs-backfill-ziye-ontrack]
~/orca/workspaces/on-track/tripodfish                     38729a3 [docs/107-roles-row]
```

Both feature branches had moved on from `de767a2` at the same time: #33 to `94768c7`, #34 to `4c36ec6`.

## Code review

Before the pull request, `/code-review medium` reviewed the branch against `main`. It found five problems:

1. **Fixed: the dashboard missed entries past the first 1000.** The API returns at most 1000 rows per request (`max_rows` in `supabase/config.toml`), and the dashboard read the entries in one request. A project with more entries would have shown wrong logged hours, shares and counts, which breaks the PRD rule that logged hours equal the sum of the entry hours. The dashboard now reads the entries page by page with `.range()` until a page comes back empty (`cfd4e8a`). Component tests cover more than one page, a short page, and an error on a later page.
2. **Fixed: planned hours with trailing zeros, and `-0`.** `1.500` was refused even though it is 1.5, and `-0` was accepted as a negative zero. These went through red, green: `adf092d` added the failing tests and `377db79` the fix.
3. **Fixed: a failed project-name load was not logged.** The dashboard now logs the error message and still shows the summary (`a10f175`).
4. **Not fixed: contributors can read `planned_hours` through the API.** The `memberships` select policy, which is older than #33, lets any member read the column. The dashboard itself is overseer-only. Restricting the column changes an existing policy and is outside this issue, so the pull request notes it and a separate issue can decide it.
5. **Fixed: the end-to-end test could repeat an earlier run's value.** A random value could match what an earlier local run had saved, and then the test could pass without the save working. The test now saves the current value plus one, so every run changes it (`c57691e`).

Left for other issues:

- **#81** has to add a "not removed" condition to `set_planned_hours` and `canSetPlannedHours` once `memberships.removed_at` exists. Until then a removed member cannot be told apart from a current one.
- **A new issue** covers the same 1000-row limit in the project log (`src/app/project-log.tsx`). The review found it while checking the dashboard, but that code was already on `main`, so it was not changed here.

## Final state, before the pull request

```
$ git worktree list
~/Desktop/fall2026/cs6983/projects/project3/on-track      de767a2 [main]
~/orca/workspaces/on-track/chimaera                       a488408 [docs/107-prd-invite-codes-members]
~/orca/workspaces/on-track/encantado                      bd66ccc [wk/sprint2-planning-edits]
~/orca/workspaces/on-track/feature-33-overseer-dashboard  c57691e [feature/33-overseer-dashboard]
~/orca/workspaces/on-track/feature-34-pdf-reports         d467b41 [feature/34-pdf-reports]
~/orca/workspaces/on-track/lungfish                       de767a2 [SeraphimHuang/research-readonly-repo-investigation]
~/orca/workspaces/on-track/tiamat                         de767a2 [SeraphimHuang/docs-backfill-ziye-ontrack]
~/orca/workspaces/on-track/tripodfish                     38729a3 [docs/107-roles-row]
```

#34 is still on its own branch and worktree, at `d467b41`.

The branch history, oldest at the bottom. The `src/lib/` work follows red, green: each `test:` commit was run and failed for the expected reason before its `feat:` commit. No `refactor:` commit was needed. The database test was also committed failing before the migration. The commits after `a2b68ed` are the code review fixes.

```
$ git log --oneline main..HEAD
c57691e test: make the overseer e2e always change the saved planned hours
a10f175 fix: log a failed project-name load on the dashboard
cfd4e8a fix: read every entry page by page so the dashboard sums them all
377db79 feat: accept planned hours with trailing zeros, and -0 as 0
adf092d test: accept planned hours with trailing zeros, and -0 as 0
a2b68ed docs: save the worktree commands and branch history for #33
94768c7 test: add an end-to-end test for the overseer setting planned hours
e0f1bca chore: seed a local-only demo overseer and an overseen project
79e28e3 feat: link the project page to the dashboard for the overseer
7af4793 feat: add the overseer dashboard with planned and logged hours per contributor
079bb5e feat: add a form for one contributor's planned hours
57e7cb4 feat: add a server action for the overseer to set planned hours
fe75a8e feat: add set_planned_hours so only the overseer sets contributors' planned hours
0eab477 test: only the overseer can set a contributor's planned hours in the database
0944170 feat: add the path to a project's overseer dashboard
3150e2a test: give each project a dashboard path with its id escaped
922f53b feat: list a project's contributors with their planned hours for the summary
6182b96 test: build the summary's contributor list from the project's members
b563e10 feat: let the overseer set planned hours for the project's contributors only
0ebb221 test: only the overseer can set planned hours, and only for the project's contributors
1246e7f feat: let only the project's overseer view its contribution summary
1f3a5e3 test: only the project's overseer can view its contribution summary
8c55d4f feat: reject planned hours outside 0 to 10000 or with more than two decimals
c446913 test: reject planned hours that are not a number, negative, too precise or over 10000
7d1c9e5 feat: parse planned hours, with an empty value clearing them
53309ef test: accept planned hours from 0 to 10000, empty clears them
```

This file is updated in the commit after `c57691e`.

## How the sessions were run

The messages to Claude in these sessions were drafted in Ziye's voice by a coordinator session and relayed to the worker session that did the work.

## Session log

`docs/worktrees/33-overseer-dashboard-session.txt` is the full record of this worker session, exported with `/export`. The user name in paths is replaced with `/Users/<user>`. The export collapses the output of commands, so it shows each command but not always everything it printed.

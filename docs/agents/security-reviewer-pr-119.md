# Security review of PR #119 by the `security-reviewer` sub-agent

- **Reviewed:** pull request [#119](https://github.com/blouyakis/on-track/pull/119), `feat/81-replace-code-remove-member` (issue #81), at head commit `41abb72`.
- **Run:** Dec 7, 2026, as a sub-agent of the Claude Code session that wrote the pull request (an Orca worker for Ziye), with the agent's own read-only tool list. The prompt pointed it at the migration's change to `private.project_role()`, the new `security definer` functions, the server actions and the other server code that reads `memberships`.
- **Below the line:** the agent's report, as it returned it. The only edit: absolute local paths are shortened to paths in the repository.
- **What was done with it:** see the end of this file.

---

**Verdict:** No blocking findings. I reviewed pull request #119 (`feat/81-replace-code-remove-member`) at head commit `41abb72941790cdbaa58c571003a0089047b18f7`.

## Findings

**suggestion (non-blocking, Risk):** The app's own check doesn't know about removed members. Only the database keeps a removed contributor out of the project page, the dashboard and entry edits.

- `src/app/project-log.tsx:114-120`
- `src/app/overseer-dashboard.tsx:167-173`
- `src/app/actions.ts:35-47` (`loadMembership`, which edit and delete use through `canModifyEntry`)

Each of these reads only `project_id, role` from `memberships`, never `removed_at`. Their `toMemberships` and `toMembership` helpers never set `removed`, so `canReadProject` and `canModifyEntry` would accept a removed row as a current membership.

Today the database refuses anyway. The new `private.project_role()` (migration line 45, `and m.removed_at is null`) makes the select policy hide even the removed user's own row, and the database tests show that (`members.test.sql`, around lines 505-512).

The risk is in a future change. If someone widens the memberships select policy (for example "a user can always read their own row") or uses a client that skips RLS, a removed contributor would get the project name, the log and the member emails, and the server code would not stop them. CLAUDE.md promises "Access is enforced twice", and here the second layer is missing.

Fix: in these three places, use `loadMemberships` from `src/app/membership-lookup.ts`, which reads `removed_at` and sets `removed`. Or add `removed_at` to the select and map it the same way.

`src/app/project-list.tsx:82-84` has the same gap. It lists the user's own memberships with no `removed_at` filter, so a removed project is left out only because of RLS. Adding `.is("removed_at", null)` would cover it.

## Checked and correct

**Migration** (`supabase/migrations/20261207120000_remove_member_replace_code.sql`)
- **`project_role()` (lines 34-46):** still `security definer` with `set search_path = ''`. It now returns null for a removed membership. `create or replace` keeps the existing grants (initial schema lines 100-102). Every policy in the initial schema (lines 121-172) goes through this function, so a removed contributor loses the projects, memberships (including their own row), entry read, insert, update and delete, and the member list.
- **`join_project()` (lines 56-90):** the user comes from `auth.uid()`, and a signed-out caller is refused. An unknown or replaced code returns `null`, the same answer as a code that never existed. Rejoining only clears `removed_at` on the same row and keeps the role, and a current member's role is unchanged. This matches the PRD.
- **`project_members()` drop and recreate (lines 97-118):** the grants are put back as they were, with `revoke all ... from public, anon` and `grant execute ... to authenticated`. Nothing is widened. Results go only to a current member (line 113). The only new column is a `removed` boolean; email exposure is the same as before.
- **`set_planned_hours()` (lines 127-168):** same overseer check as before, plus a new `removed_at is null` condition on the target.
- **`replace_invite_code()` (lines 178-217):** definer function with an empty `search_path`, schema-qualified names, the user from `auth.uid()`, and the overseer check before the update (line 192). Every refusal returns `null`, so it doesn't reveal whether a project exists. Grants are at lines 262 and 265.
- **`remove_member()` (lines 228-254):** same pattern. The overseer check is at line 240. The target must be a current contributor and not the caller (lines 247-250), so an overseer cannot remove themselves. Every refusal returns `false`. Grants are at lines 263 and 266.
- **Tables stay closed:** `authenticated` still has no insert or update on `memberships` or `projects`. `projects.invite_code` stays out of the column grant (`20261126030153_projects_create_join.sql:153-155`).
- **Migration contents:** it only adds a column and functions or narrows functions. No seed or demo data.

**Database tests** (`supabase/tests/database/members.test.sql`)
- A contributor, a non-member and a signed-out visitor are refused for both new functions (lines 94-160 and 264-345).
- A removed contributor gets nothing and cannot write (lines 488-590).
- The old code joins nothing (lines 219-245), and rejoining works (lines 593-680).

**Server actions** (`src/app/member-actions.ts`)
- Identity comes from `supabase.auth.getUser()` (lines 31-35). `projectId` and `contributorId` are bound arguments and are only treated as requests.
- The role comes from `loadMemberships`, run on the server (lines 71-76 and 102-108), and `canManageMembers` / `canRemoveMember` run before each RPC.
- Logs carry error messages only, never the invite code (lines 51-54 and 118-121). A test checks this (`src/app/__tests__/member-actions.test.ts`, around line 258).

**Other server code**
- `src/app/dashboard-actions.ts:47-53`: same pattern. The removed flag goes through `loadMemberships`, so `canSetPlannedHours` refuses a removed target.
- `src/lib/visibility.ts:26-36, 80-103`: `roleIn` treats `removed === true` as no membership. `canRemoveMember` refuses self-removal and requires a current contributor as the target.

**UI**
- `src/app/project-log.tsx:142, 247, 251`: Replace code and the member list are rendered only when `canManageMembers` is true (the overseer).
- `src/app/project-log.tsx:131-136`: a removed or non-member user gets the same "does not exist, or you are not a member" text as for a project that doesn't exist.
- `src/components/member-list.tsx` and `src/components/replace-invite-code.tsx`: client components that only call the server actions, which check access again. No `dangerouslySetInnerHTML`, and no links built from user text.

**Secrets:** none found in the diff. No new dependencies, and `package-lock.json` is unchanged.

## Not checked

- I did not run the pgTAP tests or apply the migration. I read the SQL and the tests only.
- The hosted project's actual function ACLs, including whether default privileges in the `private` schema give `anon` execute on `private.project_role`. This PR doesn't change that, but I couldn't confirm it.
- Concurrency: an overseer replacing the code while a removed contributor rejoins at the same moment. Both are single statements, but I did not test it.
- Runtime behavior of the server actions under Next.js 16.4 `cacheComponents`, and whether `refresh()` leaves any stale page content showing to a just-removed user until they navigate.
- Required CI checks (Gitleaks, `npm audit`) for this PR. I did not run `gh pr checks`.

---

## What was done with it

- **The suggestion was fixed** in the same pull request (a `test:` commit, then a `fix:` commit). The project page, the dashboard and the entry actions now read `removed_at` with the user's own membership and treat a removed row as no membership; the project list leaves out a removed row. It is filtered in code rather than with `.is("removed_at", null)`, so the existing test fakes stay as they are. Tests for each place show a removed row, as if Row Level Security had let it through, getting no data.
- **Not checked, and how it was covered instead:** the pgTAP tests were run by the writing session (129 pass on a fresh local stack, 53 of them new). The full path (remove with the code replaced, the removed contributor shut out, the old code refused, rejoining with the new code) was walked once in a browser against a production build and the local stack. `anon` has no execute on `private.project_role()` locally (`revoke all ... from public`, granted to `authenticated` only, in the initial schema); the hosted ACLs were not checked.

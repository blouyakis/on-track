# Security review of PR #79 by the `security-reviewer` sub-agent

- **Reviewed:** pull request [#79](https://github.com/blouyakis/on-track/pull/79), `feature/22-project-log-filters`, at head commit `7ab85e2`.
- **Run:** Nov 30, 2026, 17:50 to 17:53 UTC, as a separate headless Claude Code session started as the agent. The command, the run's numbers and what was done with the findings are in [`README.md`](README.md).
- **Below the line:** the agent's report, exactly as it returned it.

---

**Verdict:** No blocking findings. Reviewed pull request 79 (`feature/22-project-log-filters`) at head commit `7ab85e2`, all 11 changed files, plus the two earlier migrations and `src/lib/visibility.ts` that the change relies on.

## Findings

**1. question (non-blocking, Risk):** `supabase/migrations/20261130152640_project_members.sql:25` returns `auth.users.email` for every member, and the app shows it as the author's name (`src/components/entry-list.tsx:79`).

- **Scenario:** The email is only as trustworthy as sign-up. The local stack has `enable_confirmations = false` (`supabase/config.toml:232`), and the hosted setting is not in the repository. If the hosted project also skips confirmation, someone holding an invite code can sign up with an address they do not own, such as a teammate's or the instructor's. Their entries then appear in the log under that address.
- **Fix:** Confirm that "Confirm email" is on in the hosted project's Auth settings and say so in the pull request. If it must stay off, the log should not present the email as a verified identity.

**2. question (non-blocking, Risk):** `supabase/migrations/20261130152640_project_members.sql:25`, together with `join_project` in `20261126030153_projects_create_join.sql`.

- **Scenario:** Joining needs only the invite code and no approval. No migration lets `authenticated` rotate a code or remove a member. Before this change, a leaked or forwarded code exposed the project's entries, user ids and roles. It now also exposes every member's sign-in email, including the overseer's, which is useful for phishing.
- **Context:** The pull request states that members see each other's emails, so this is a known decision, not a leak to non-members.
- **Fix:** Record it as an accepted risk, or open a follow-up for a display name or for invite code rotation.

## Checked and correct

- **Identity from the session:** `src/app/project-log.tsx:70` uses `supabase.auth.getUser()`, and line 74 redirects a signed-out visitor to the fixed `SIGN_IN_PATH` without relying on the proxy.
- **Role from the membership, looked up on the server:** `project-log.tsx:101-108` queries `memberships` by the session's user id and the URL's project id.
- **Visibility check before any read:** `canReadProject` at `project-log.tsx:118` runs before the reads at lines 129-154, including the new `loadMembers` call at line 152.
- **No membership, no data:** a non-member gets the same "does not exist, or you are not a member" message (lines 118-124). The new test at the end of `src/app/__tests__/project-log.test.tsx` asserts that only `memberships` is read and no database function is called, whatever filters are in the URL.
- **Invite code:** still requested only when `canSeeInviteCode` is true (`project-log.tsx:148`). The narrowed assertion in `project-log.test.tsx` (`not.toHaveBeenCalledWith("project_invite_code", …)`) still guards that rule.
- **`security definer` function** (`20261130152640_project_members.sql`):
  - `set search_path = ''` and schema-qualified names (lines 23, 26-29).
  - No user argument; the caller comes from `auth.uid()` inside `private.project_role`.
  - Its own membership check before any row is returned (line 29).
  - `revoke all … from public, anon` and a grant to `authenticated` only (lines 35-36).
  - It returns `user_id`, `email` and `role` only, with no invite code and no `planned_hours`.
  - No dynamic SQL.
- **No grant widened:** the migration adds one function and loads no seed or demo data. The column grant on `projects.invite_code` is untouched.
- **Database test:** `supabase/tests/database/project-members.test.sql` shows a non-member getting no rows (lines 119-126), the same empty answer for a missing project and a null id (128-138), and a signed-out visitor refused with `42501` (153-161).
- **Input validated on the server:** `parseEntryFilters` (`src/lib/entry-filters.ts:82-136`) is called at `project-log.tsx:169`.
  - The contributor must be one of the project's contributor ids from the database (line 96).
  - The type must pass `isEntryType` (line 107).
  - Dates must be real `YYYY-MM-DD` dates (lines 73-77).
- **Filters only narrow:** `filterEntries` (`entry-filters.ts:24-39`) runs in memory on rows already scoped by `.eq("project_id", projectId)` at `project-log.tsx:142`, so no URL value reaches a query.
- **Output:** emails and echoed filter values are rendered as React text and `defaultValue` (`entry-filter-form.tsx:42`, `entry-list.tsx:79`). There is no `dangerouslySetInnerHTML` in the diff. The existing `http(s)`-only link rule and `rel="noopener noreferrer"` in `entry-list.tsx` are unchanged.
- **Redirects and form target:** the form action is `projectPath(projectId)` (`project-log.tsx:219`), a fixed `/projects/<encoded id>` path built after the membership check.
- **Secrets and configuration:**
  - No keys, tokens or connection strings in the diff; the invite codes in the tests are fixtures.
  - No new `process.env` use.
  - No change to `.github/`, `.mcp.json`, `package.json` or `package-lock.json`.
  - No new dependency (`next/form` ships with Next.js).
- **Logging:** `project-log.tsx:262` logs `error.message` only. The user sees a generic fallback ("Teammate"), and a test asserts the database error text is not rendered.
- **Server-side requests:** nothing in the change fetches a user-supplied URL.

## Not checked

- **The hosted database.** The pull request says the migration was applied to the hosted project before review. I cannot confirm that the function there matches the file at `7ab85e2` or that its grants are the same. This review therefore did not gate that deployment.
- **Hosted Auth settings,** including email confirmation (finding 1).
- **Running behaviour.** I ran no tests and did not start the app. CI checks pass on the pull request, but by the pull request's own account `supabase test db` is not part of CI, so the pgTAP file was read, not run.
- **Caching in the running app.** The component awaits `connection()` and the diff has no `use cache`, but I did not verify behaviour under `cacheComponents`.
- **Unchanged code outside this path:** `src/utils/supabase/proxy.ts`, the sign-in flow, and the entry-creation action.
- **Line numbers** were derived from the diff hunks at the head commit and may be off by a line.
- **The pull request's own "Security check: no findings"** was treated as a claim and not relied on.

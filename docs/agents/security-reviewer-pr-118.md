# Security review of PR #118 by the `security-reviewer` sub-agent

- **Reviewed:** pull request [#118](https://github.com/blouyakis/on-track/pull/118), `feat/115-reports-top-pdf-polish`, in three runs:
  1. the first run, at head commit `e5616af` (everything up to it);
  2. addendum 1, `e5616af..9fb0337` (the two table-layout commits);
  3. addendum 2, `9fb0337..e1578c3` (the docs commit `4e61c88`, the planned-hours commits including the new `memberships.planned_hours` read in `src/app/project-log.tsx`, and the "Diff. (range)" rename).

  The test-only commit `31de3a4` after `e1578c3` adds the assertion that addendum 2 suggested; it was not reviewed again.
- **Run:** Dec 7, 2026 (first run and addendum 1) and Dec 8, 2026 (addendum 2), as a sub-agent of the Claude Code session (an Orca worker) that wrote the pull request, with read-only commands. Addendum 1 is a second turn of the first sub-agent; addendum 2 is a fresh run.
- **What was done with the findings:** at the end of this page, below the agent's report.
- **Below the line:** the agent's report and both addenda, exactly as it returned them.

---

**Verdict:** No blocking findings. Reviewed pull request 118 at head commit `e5616af`: all 9 changed files, plus `src/proxy.ts`, `src/utils/supabase/proxy.ts`, `src/lib/auth-routes.ts`, and the URL-fetching code in `pdfmake` 0.3.15 (`node_modules/pdfmake/src/URLResolver.js`, `Printer.js`) that this change relies on.

## Findings

**1. question (non-blocking, Risk):** `public/fonts/Inter-Regular.ttf`, `Inter-SemiBold.ttf`, `Inter-Italic.ttf` are three binary files with no recorded source or checksum.

- **Scenario:** `src/components/download-pdf.ts:22-29` passes these files to pdfmake's font parser in every user's browser. A reviewer cannot read a TTF in the diff. A tampered file would therefore pass review unnoticed, and a parser bug would be reachable from it. This is a supply-chain concern (A08). Using it needs write access to the repository, so no other user's data is exposed through it.
- **Fix:** In the pull request, give the upstream release (Inter 4.1, the URL of the release archive) and the SHA-256 of each file, so the partner can check them against upstream. Optionally, add the checksums to `public/fonts/Inter-LICENSE.txt` or to a short README beside it.

No other findings.

## Checked and correct

- **The Reports section still renders only after the membership check.**
  - `src/app/project-log.tsx:121-127` returns the generic "does not exist, or you are not a member" message before any project data is read.
  - The `ReportDownload` element (`project-log.tsx:228`) is inside the JSX returned after that early return.
  - Its props `members` and `allEntries` come from the reads at lines 133-158, which run only after `canReadProject`.
  - Moving the section only changed its order in the same return block (it now sits above `showInviteCode &&` at line 240). It adds no new data and no new read.
  - The invite code is not passed to `ReportDownload`.
- **Identity from the session:** `project-log.tsx:71-77` uses `getUser()` and redirects to the fixed `SIGN_IN_PATH`. This code is unchanged.
- **The pdfmake fetch policy is sound** (`src/components/download-pdf.ts:17-21`).
  - The allowlist is an exact-match `Set` of three absolute hrefs built from constants (`src/lib/report-document.ts:82-87`) and `window.location.origin`. Nothing in it comes from the user.
  - In pdfmake 0.3.15, the only fields fetched by URL are font descriptors, `docDefinition.images`, `attachments` and `files` (`Printer.js` `resolveUrls`). The builders in `report-document.ts` never set `images`, `attachments` or `files`.
  - User text (details, links, attendees, decisions, action items, emails, project name) goes only into `text` and `link`. pdfmake never fetches those, so neither details nor links can make it request a URL. That rules out cross-site requests from the browser and data exfiltration through a fetch.
  - The policy is applied on every redirect hop (`URLResolver.js:12`), and again to the final URL when the browser followed a redirect (`URLResolver.js:81-86`). A redirect away from `/fonts/` is therefore refused.
  - `setUrlAccessPolicy` is called before `createPdf` on every download, so the module singleton never runs without the policy.
- **Links stay clickable only for http(s):** `report-document.ts:246` (`/^https?:\/\//i`) and line 292. Any other scheme, such as `javascript:` or `file:`, is written as plain text with no `link` annotation. The PR only changed the label style on that line.
- **No server-side fetch of a user URL (A10):** the fonts are fetched by the browser, from fixed same-origin paths. No server code was added.
- **Proxy matcher left unchanged (`src/proxy.ts:12-14`):** this does not matter for security, and keeping it is acceptable.
  - `/fonts/*.ttf` requests go through `updateSession`, which runs `getClaims()` and, for a signed-out visitor, redirects to `/sign-in` (`src/lib/auth-routes.ts:25`).
  - For signed-in users, which is the only case where a download can happen, the request passes through unchanged. Any refreshed cookies are sent with the cache headers that stop shared caches from storing them (`src/utils/supabase/proxy.ts:36-41`).
  - For a signed-out visitor, the redirect ends at `/sign-in`, which is outside the allowlist, so pdfmake refuses it.
  - Adding `ttf` to the excluded extensions would also be safe. The fonts are public open-source files with no user data, the same as the `.svg` and `.png` files already excluded. The difference is performance (one fewer `getClaims()` call per font), not security. Neither choice weakens a check. The pages and actions do not depend on the proxy for fonts.
- **Serving `public/fonts/` publicly:** the files are static, contain no user or project data, and are licensed under the SIL OFL 1.1 (`public/fonts/Inter-LICENSE.txt`), which allows redistribution. Serving them publicly is not a concern.
- **Output:** no `dangerouslySetInnerHTML` in the diff. The PDF definitions are plain data built in the browser from data the user can already see (CLAUDE.md architecture decision 6).
- **Secrets and configuration:** no keys, tokens or connection strings in the diff. No new `process.env` use. No change to `package.json`, `package-lock.json`, `.github/`, `.mcp.json`, `supabase/` or `src/proxy.ts`. No new npm dependency, and the `vfs_fonts` import was removed.
- **Logging:** the change adds no logging.
- **Test change:** `src/app/__tests__/project-log-reports.test.tsx:144-156` now checks for the new position. The existing tests in that file that cover non-members are untouched by the diff.

## Not checked

- **The font binaries themselves.** I did not compare them byte for byte with the upstream Inter 4.1 release (finding 1).
- **Running behaviour.** I did not run tests or start the app. I did not watch the font requests, the proxy's behaviour on `/fonts/*.ttf`, or a refused URL in a real browser. The pull request reports a Playwright check of the policy; I treated that as a claim.
- **The browser build.** I read pdfmake's `src/` and grepped `build/pdfmake.js` for the matching policy checks (lines 59799, 59874). I did not trace the whole bundled build.
- **Behaviour when a session expires during a download.** Font requests would be redirected and the download would fail. That affects availability, not security, and I did not check it in the running app.
- **Commits after `e5616af`,** including the planned table styling. Those should be re-checked if they touch anything other than `report-document.ts` layout values.
- **Line numbers** are from `git show e5616af:<path>` and the pdfmake sources in this checkout's `node_modules`.

**Run details:** 9 tool calls in 1 turn, all read-only (`gh pr view`, `git log`, `git diff`, `git show`, `cat`, `grep`, `sed` and `ls` on repository and `node_modules` files). No tool call was refused.

## Addendum: re-check of commits after `e5616af` (head `9fb0337`)

- **Reviewed:** `git diff e5616af..9fb0337`, which covers commits `845342a` (`test:`) and `9fb0337` (`feat:`), read locally. The local branch `feat/115-reports-top-pdf-polish` is at `9fb0337`. These commits are not pushed yet, so this addendum covers the local commits only.
- **Verdict:** No blocking findings. No new findings.

### Checked and correct

- **The custom table layout is fixed code with no user input.** It is in `src/lib/report-document.ts:98-116`.
  - `REPORT_TABLE_LAYOUT` is a constant name (`"ontrackTable"`).
  - The functions in `REPORT_TABLE_LAYOUTS` return only constant numbers and colors. They read only the line index `i` and `node.table.body.length`.
  - No report content (details, links, emails, project name) is read, run or turned into a layout.
- **The table names its layout with that constant only:** `report-document.ts:241` (`layout: REPORT_TABLE_LAYOUT`). The definition stays plain data. No user value can choose a layout or inject a function: the builder writes the `layout` key, and user strings go only into `text` and `link`.
- **Registering the layout cannot be steered by a user:** `src/components/download-pdf.ts:34` calls `pdfMake.addTableLayouts(REPORT_TABLE_LAYOUTS)`. That merges a module constant into pdfmake's layout table (`node_modules/pdfmake/src/base.js:89-91`). It runs no `eval` and fetches nothing. It runs after the URL policy is set (line 25) and before `createPdf` (line 35).
- **The fetch policy still holds:** the layout does not add `images`, `attachments` or `files` to the definition. The three font URLs are still the only fetchable resources, and `setUrlAccessPolicy` is unchanged (`download-pdf.ts:25`).
- **Links are still clickable only for http(s):** `report-document.ts:269` and `315` are unchanged apart from moving down the file.
- **Nothing else touched:** only `src/lib/report-document.ts`, `src/components/download-pdf.ts` and `src/lib/__tests__/report-layout.test.ts` changed. No change to `src/app/`, `src/proxy.ts`, `supabase/`, `.github/`, `.mcp.json`, `package.json` or `package-lock.json`, and no new dependency or secret.

### Finding 1 (font provenance): status

- The coordinator reports that the three TTFs in `public/fonts/` have the same SHA-256 as `extras/ttf/` in the upstream Inter 4.1 release archive (`https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip`). The checksums will go in the pull request description and this report.
- **I did not verify this myself.** It would mean downloading the archive and hashing files, which my read-only command list does not allow. Treat finding 1 as answered once the checksums are published and the partner has compared them with upstream. Until then it stays open (non-blocking).

### Not checked

- The upstream checksum comparison (above).
- Running behaviour of the layout in pdfmake: no tests run, no PDF rendered.
- Any commit after `9fb0337`. If the commits are rebased before pushing, the pushed head should be compared with `9fb0337`.

**Run details (addendum):** 2 tool calls in 1 turn, both read-only (`git log`, `git diff`, `git show`, `git rev-parse`, and `grep` on `node_modules/pdfmake/src/base.js`). No tool call was refused. Whole review so far: 11 tool calls in 2 turns, none refused.

## Addendum 2: re-check of commits 9fb0337..e1578c3

**Verdict:** No blocking findings. I reviewed the local commits 9fb0337..e1578c3 on `feat/115-reports-top-pdf-polish` (PR #118, head `e1578c3`, not pushed yet). Commit `4e61c88` changes docs only, and I skimmed it only to see what the earlier run covered.

### Findings

**question (non-blocking, Risk): contributors now get every contributor's planned hours, which the app showed only to the overseer until now**
- `src/app/project-log.tsx:172-176` reads `memberships.planned_hours` for every viewer who passes `canReadProject`. That includes contributors.
- `src/app/project-log.tsx:234-242` and `:277` pass the result to the client component `ReportDownload`. So the hours are in the page's server payload for a contributor, whether or not they download a report.
- Until now, planned hours appeared only on the overseer dashboard. That page is gated by `canViewSummary` at `src/app/overseer-dashboard.tsx:202`, which allows only `overseer` (`src/lib/visibility.ts:53-59`).
- Scenario: a contributor opens the project page, or downloads the summary PDF, and sees the planned hours the overseer set for each teammate.
- This is not a cross-project leak. The select policy "Members can read their project's memberships" (`supabase/migrations/20261119011952_initial_schema.sql:127-131`) together with `grant select on public.memberships to authenticated` (`:116`) already lets any member read their own project's `planned_hours` straight from the REST API.
- The PRD lets contributors "download reports for their project". Its summary report is "totals per contributor", and planned hours appear only under "Overseer dashboard". So the PRD neither requires nor forbids this.
- Fix: confirm with the partner that contributors may see planned hours. If they may not, pass `plannedHours` only when `canViewSummary` is true and narrow the column at the database (a column grant or a function). If they may, record that decision in the PR.

**suggestion (non-blocking, Risk): the non-member test does not check the new read**
- `src/app/__tests__/project-log-reports.test.tsx:160-170` checks that a non-member gets no `project_members` rpc call. It does not check that the new `memberships` read of `user_id, planned_hours` never runs.
- I checked the code itself: the read is at line 173, after the early return at line 133, so it cannot run for a non-member. But no test would catch the call being moved above the check.
- Fix: in that test, assert that the `from("memberships")` call selecting `planned_hours` was not made.

**suggestion (non-blocking, Risk): no database test shows a non-member being refused when reading `memberships`**
- `supabase/tests/database/planned-hours.test.sql:206-230` and `:316-327` read `memberships` after `reset role` (as the superuser). The signed-out section at `:333` tests only `set_planned_hours`.
- I found no pgTAP test where a signed-in non-member gets 0 rows from `select ... from public.memberships`, or where `anon` is refused.
- The policy and grants are correct as written. This change now relies on them as the second layer for a column the app shows, so a regression test is worth adding.
- Fix: add one test where a non-member's select returns no rows, and one where `anon` gets error `42501`.

### Checked and correct

- **Identity comes from the session.** `getUser()` in `ProjectLog` (`src/app/project-log.tsx`, inside `ProjectLog` above line 110), and a signed-out visitor is redirected before any read. `userId` is passed in from `user.id` and is never taken from the client.
- **The project id is treated as a request.** The id from the route segment goes to a membership lookup filtered by `user_id = userId` (`src/app/project-log.tsx:117`), then to `canReadProject` (`:133`). No role or user id comes from the client.
- **The read runs only after the membership check.** The new `memberships` select is inside the `Promise.all` at `:146`, which runs after the early return at `:133`. A non-member gets the same "does not exist, or you are not a member" message as before.
- **RLS is the second layer.** `memberships` has RLS enabled (`20261119011952_initial_schema.sql:109`). `anon` and `authenticated` lose all privileges (`:114-115`) and get back only `select` for `authenticated` (`:116`). The select policy decides by `private.project_role(project_id)` (`:127-131`), and `project_role` is `security definer`, uses `set search_path = ''`, and takes the user from `auth.uid()` (`:88-99`). A forged `projectId` returns no rows.
- **Only two columns are read.** The select asks for `user_id, planned_hours` (`:174`), and `toPlannedHours` (`:59-66`) keeps only those two fields. No email and no invite code is added.
- **The client component gets only allowed data.** `toSummaryMembers` (`src/lib/summary-members.ts`) keeps planned hours only for `contributor` rows, so the overseer's `plannedHours` is `null`. `members` already came from the membership-checked `project_members()` rpc. Entries are unchanged.
- **Reports are still built in the browser.** `src/lib/report-document.ts:32,203` only renders data that was passed in. No new endpoint, no fetch, no URL is built.
- **Logging stays safe.** `src/app/project-log.tsx:180` logs only `plannedResult.error.message`, never the hours. `src/components/report-download.tsx:81` logs only the error message. No new log carries entry contents, planned hours, emails or the invite code.
- **A failed read fails closed.** When the planned-hours read fails, no report is offered (`:234-235`), so no report with incomplete data is made.
- **Output is safe.** The new header and note in `report-document.ts:275,291-298` are fixed strings. There is no `dangerouslySetInnerHTML`, no new link output, and no redirect.
- **Nothing else in scope changed.** No secrets in the range. No migration, workflow, `.mcp.json` or dependency change.

### Not checked

- The real PostgREST behavior on the hosted project (that `memberships` RLS and grants there match the migrations). That needs the hosted database, which I did not query.
- The rendered RSC payload in a running app (that only the listed props are serialized). I did not start the app.
- `docs/agents/security-reviewer-pr-118.md` in `4e61c88`: I skimmed it for what was covered and did not re-review it as a security artifact.
- The tests in `src/lib/__tests__/report-summary.test.ts` and `report-layout.test.ts`: I left these out because they cover only layout and math.

### Run details

- **Tool calls:** 12 Bash calls, all read-only: `git log`, `git diff`, `git show`, `git ls-tree`, `ls`, `grep`, `sed` on tracked files. No Read calls, no edits, no `gh` calls (the head is local only).
- **Turns:** one.
- **Refusals or blocks:** none. The guard hook blocked nothing, and I read no env file.

---

## What was done with the findings

- **Finding 1 (font provenance).** The worker session downloaded the upstream release archive and hashed it. The three files in `public/fonts/` are byte-identical to `extras/ttf/` in [Inter 4.1](https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip). The checksums are in the pull request description and here, so Barbara can compare them with upstream:

  | File | SHA-256 |
  | --- | --- |
  | `Inter-Regular.ttf` | `40d692fce188e4471e2b3cba937be967878f631ad3ebbbdcd587687c7ebe0c82` |
  | `Inter-SemiBold.ttf` | `78a843fade9d4612a5567302fb595b56976eb5fcebf4fea5a5912d638bafcde3` |
  | `Inter-Italic.ttf` | `bbc051dd204b5019a1aa0bc0ae2aa8a05ab13e7a3f979fa357631dc7feb6833a` |

  The checksums were not added to a file in `public/`, since everything there is served to every visitor and the license file should stay the upstream text.

- **Proxy matcher.** Left unchanged. The reviewer confirmed it does not matter for security, and the pull request stays focused.

- **Addendum 2, question 1 (contributors see every contributor's planned hours).** This is intended. Ziye decided that the summary report shows planned hours to both roles, and Barbara approved it in her review of #118. The existing policy already lets any member read their project's memberships, so no query or policy changed. The decision is recorded in the pull request description.
- **Addendum 2, suggestion 2 (the non-member test does not check the new read).** Fixed in `31de3a4`. The non-member test in `src/app/__tests__/project-log-reports.test.tsx` now asserts that no `memberships` select asks for `planned_hours`, and the member tests assert that it does.
- **Addendum 2, suggestion 3 (no database test for a non-member reading `memberships`).** Not done in this pull request. This change adds no table, policy or function: it reads through the existing policy from the initial schema. A pgTAP test for that policy belongs with the schema, and adding one here without running the local Supabase stack would leave it untested. It is a candidate for a follow-up issue.

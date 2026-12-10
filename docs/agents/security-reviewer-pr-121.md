# Security review of PR #121 by the `security-reviewer` sub-agent

No security review was recorded for PR #121 before main was merged in, so this file starts with that addendum.

## Addendum: after merging main (PR #118 and #119) into the branch

- **Reviewed:** pull request [#121](https://github.com/blouyakis/on-track/pull/121), `feat/120-logo` (issue #120), at local head `087a045`. That covers merge commit `65d22d7` (origin/main into the branch, with one conflict in `src/lib/report-document.ts`, both sides kept) and the two commits after it, which move the report logo down 2pt.
- **Run:** Dec 8, 2026, as a sub-agent of the Claude Code session that did the merge (an Orca worker for Ziye), with the agent's own read-only tool list. The prompt asked it to review the PR's net change against main (`git diff origin/main HEAD`) and the merge resolution (`git show 65d22d7 --cc`), and to confirm that nothing from #118 was lost and that the SVG is a static string.
- **Below the line:** the agent's report, as it returned it. The only edit: absolute local paths are shortened to paths in the repository.
- **What was done with it:** see the end of this file.

---

**Verdict:** No blocking findings in pull request #121. I reviewed local HEAD `087a045` against `origin/main`, along with merge commit `65d22d7` and its first parent `442c5fe`.

**Findings**

None. The PR adds no code that touches identity, roles, data access, input handling, secrets or the database.

**Checked and correct**

- **Net change against main is cosmetic only.** `git diff origin/main HEAD` touches 11 files: the two SVGs, removal of `favicon.ico`, `app-title.tsx`, `app-shell.tsx`, `auth-page.tsx`, `logo.ts`, 15 lines in `report-document.ts`, and tests. Nothing changed under `supabase/`, `.github/`, `.mcp.json`, `package.json`, `package-lock.json`, `src/app/` server actions, `src/utils/supabase/`, `src/proxy.ts`, `src/components/download-pdf.ts` or `src/lib/member-label.ts`. `origin/main` is an ancestor of HEAD, so the net diff shows exactly what this PR adds on top of main.
- **The SVG is a fixed string with no user data, scripts or external references.**
  - `src/lib/logo.ts:4-10` is a template literal with no `${}` interpolation.
  - It contains only `rect`, `circle` and `path` with literal colours. There is no `<script>`, no `on*` handler, no `<image>`, `href` or `xlink:href`, and no `<foreignObject>` or `<style>`. The only URL is the `xmlns` namespace, which is never fetched.
  - `public/logo.svg` and `src/app/icon.svg` are byte-for-byte the same as that string. `src/lib/__tests__/logo.test.ts` checks this, so a later edit to one copy cannot drift silently.
- **No unsafe rendering.** `src/components/app-title.tsx:8` shows the logo through a plain `<img src="/logo.svg">` with a fixed path. An SVG loaded through `<img>` cannot run script. There is no `dangerouslySetInnerHTML`.
- **The report title adds nothing a user controls.** `src/lib/report-document.ts:76-86` (`titleWithLogo`) gets `title` only from the fixed strings "Summary report" and "Detailed report". The project name stays a separate text node (`:139`) and is never put into the SVG.
- **pdfmake's URL access policy is unchanged.** `download-pdf.ts` is identical to main. `src/components/download-pdf.ts:25` still lets pdfmake fetch only the four Inter font URLs on the app's own origin. The logo is passed inline, so it needs no fetch.
- **The merge kept everything from #118.**
  - `git diff 442c5fe 65d22d7 -- src/lib/report-document.ts` matches main's version except for the `LOGO_SVG` import and `titleWithLogo`.
  - Unchanged from main: the `removed` and `plannedHours` fields on `ReportMember`, `memberLabel(m)` in both reports, the "Unknown member" fallback for authors with no membership, `REPORT_FONT_FILES` as same-origin paths, the table layouts, and the `isWebLink` check (`/^https?:\/\//i`) that decides whether a link in a report is clickable.
  - The two commits after the merge change only the logo's `margin` and its test.
- **No secrets** appear anywhere in the diff.

**Not checked**

- How the SVG actually renders in pdfmake (svg-to-pdfkit) in a browser. I did not run the app or build a PDF.
- How Next.js serves `src/app/icon.svg` (the `Content-Type`, and whether removing `favicon.ico` leaves any reference to it). This needs the running app. It has no security impact either way.
- The hosted Vercel and Supabase settings. This change does not touch them.

---

## What was done with it

- No findings, so nothing was changed because of the review.
- On "Not checked": both reports were rendered with pdfmake in Node from the merged code (the Inter fonts, the logo through svg-to-pdfkit), and page 1 of each was checked as an image. The logo draws correctly; the 2pt margin in `087a045` came from that check. `npm run build` passes with `src/app/icon.svg` as the only icon, and the only code that names `favicon.ico` is the matcher in `src/proxy.ts` (and its test), which skips it along with every `.svg`, so the new icon is not sent through the auth proxy either.

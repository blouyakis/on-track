# Mutation testing with Stryker (#47)

Mutation testing checks whether the tests notice when the code's behavior changes. Stryker makes many small changes ("mutants") to `src/lib/`, such as turning `>` into `>=`, deleting a condition or emptying a string, and runs the tests against each one. A mutant is **killed** when a test fails, and **survives** when every test still passes. The mutation score is the share of mutants killed.

## Result

| Run | Mutants | Killed | Survived | No coverage | Timeout | Ignored | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| First run, `ignoreStatic: true` | 1137 (+141 ignored) | 1018 | 115 | 4 | 0 | 141 | 89.53% |
| First run, `ignoreStatic: false` | 1278 | 1165 | 109 | 4 | 0 | 0 | 91.16% |
| Final run before rebasing, on 52a9170 | 1280 | 1189 | 89 | 2 | 0 | 0 | 92.89% |
| **Final run** on ec69814 (`ignoreStatic: false`) | **1298** | **1204** | **88** | **2** | **4** | **0** | **93.07%** |

Both first runs measured the tests on `main` at 52a9170. This branch was then rebased onto `main` at ec69814, after #140 (random member aliases in the digest, and the digest's hours from a separate all-time read). The final run measured that, with this branch's tests, and took 3 minutes 43 seconds on an 11-core Mac with `concurrency: 4`, on Dec 11, 2026.

The scores and the per-file table were measured before #144 (issue #43), which changes `auth-routes.ts` and `credentials.ts` and adds `password-recovery.ts`. Once #144 is merged, they no longer cover all of `src/lib/`. Re-run `npm run test:mutation` for the retrospective to get a current score.

The mutant count changed twice. The planned-hours fix (below) added two, by changing a regular expression. #140 added 18: 12 in contribution-summary.ts and 6 in project-digest.ts.

Stryker counts a timeout as detected. The 4 timeouts are mutants of `randomAlias` that make every alias the same, such as an empty alphabet or a constant code: `buildDigestInput` then draws again forever, looking for an alias it has not used, and the tests time out.

Of the 90 mutants left (88 survived, 2 no coverage), none is a missing test for a rule in the PRD:

- **37 are equivalent**: no input can tell them from the real code.
- **51 change only presentation**: the PDF layout (46) and the digest prompt's blank lines (5).
- **2 differ only for years 0000 to 0099** in an entry's date.

Each one is listed below.

Final score per file:

| File | Score | Killed | Survived | No cov. |
| --- | ---: | ---: | ---: | ---: |
| auth-routes.ts | 89.47% | 17 | 2 | 0 |
| contribution-summary.ts | 97.12% | 101 | 3 | 0 |
| credentials.ts | 100% | 65 | 0 | 0 |
| digest-prompt.ts | 77.27% | 17 | 5 | 0 |
| entry-filters.ts | 95.20% | 119 | 6 | 0 |
| entry-types.ts | 96.43% | 27 | 1 | 0 |
| entry-validation.ts | 96.07% | 171 | 7 | 0 |
| invite-code.ts | 93.75% | 15 | 1 | 0 |
| iso-date.ts | 89.47% | 17 | 2 | 0 |
| logo.ts | 100% | 1 | 0 | 0 |
| member-label.ts | 100% | 6 | 0 | 0 |
| planned-hours.ts | 98.04% | 50 | 1 | 0 |
| project-digest.ts | 98.41% | 124 (4 timeouts) | 0 | 2 |
| project-name.ts | 100% | 13 | 0 | 0 |
| project-path.ts | 100% | 4 | 0 | 0 |
| report-document.ts | 83.72% | 252 | 49 | 0 |
| report-file-name.ts | 93.94% | 31 | 2 | 0 |
| report-range.ts | 91.84% | 45 | 4 | 0 |
| sort-entries.ts | 92.86% | 13 | 1 | 0 |
| summary-members.ts | 89.29% | 25 | 3 | 0 |
| uuid.ts | 100% | 19 | 0 | 0 |
| visibility.ts | 98.70% | 76 | 1 | 0 |

## How to run it

```bash
npm run test:mutation
```

It writes an HTML report to `reports/mutation/mutation.html` and a JSON one beside it, and prints the table above. Both `reports/` and Stryker's working copy, `.stryker-tmp/`, are ignored by git, ESLint and Prettier, and Vitest skips the working copy.

It is not in CI. A full run takes about 4 minutes and is not a required check (issue #47). Run it after changing `src/lib/` or its tests.

## Setup

- `@stryker-mutator/core` and `@stryker-mutator/vitest-runner`, both pinned at 10.1.1, as dev dependencies. They need Node 22 or later (we use 26) and Vitest 2 or later (we use 5.1.1). No TypeScript checker plugin.
- `stryker.config.mjs`:
  - `mutate`: `src/lib/**/*.ts`, without `src/lib/__tests__/`.
  - `testRunner: "vitest"` with `vitest.config.mts`, the same config as `npm test` (jsdom and the `server-only` alias). Stryker runs without coverage, so the coverage thresholds there do not apply.
  - `coverageAnalysis: "perTest"`: each mutant runs only the tests that reach it. Those include the tests in `src/app/`, so a mutant that a server action's test kills counts as killed.
  - `concurrency: 4`.
  - `thresholds: { high: 80, low: 60, break: null }`: they only color the report. A low score does not fail the run.
  - `ignoreStatic: false` (see below).

### Why `ignoreStatic` is false

A static mutant is in code that runs once, when a module loads, such as a constant. With `ignoreStatic: true`, Stryker skips those, and it runs a mutant that runs both at load time and inside a test only against the tests it saw run it.

The first run used `true`, and it hid two things:

1. **141 mutants were ignored**, so the score left them out: entry-validation.ts 26, report-document.ts 36, entry-types.ts 20, digest-prompt.ts 14, uuid.ts 12, credentials.ts 11, planned-hours.ts 10, auth-routes.ts 4, contribution-summary.ts 3, project-digest.ts 3, invite-code.ts 1, logo.ts 1.
2. **Mutants that tests already kill were reported as survived.** `report-layout.test.ts` and `report-logo.test.ts` build their reports at `describe` level, outside any `test()`, so Stryker did not count those tests as reaching the report code. A mutant such as `pageSize: "A4"` to `""` was run without the test that checks for A4, and survived. For report-document.ts alone, `true` gave 195 killed and 70 survived, and `false` gave 249 killed and 52 survived.

With `false`, every mutant is tested, and static ones run against every test. The cost is small here: a full first run went from about 3 minutes 25 seconds to 4 minutes 45 seconds. The final run, with the new tests, took 3 minutes 40 seconds.

## Bug found

**`parsePlannedHours` accepted a third decimal place followed by a zero**, such as `1.0010` (1.001) or `2.0050` (2.005).

- The check was `/\.\d{2}\d*[1-9]$/`: more than two decimals and ending in 1 to 9. Its comment said trailing zeros add no precision, so `1.500` is `1.5` and is accepted. But `1.0010` ends in 0, so it was accepted too, though without its trailing zero it is still `1.001`.
- Stryker's mutant that drops the `$` anchor survived. That mutant matches `.001` anywhere in the number and so rejects `1.0010`: it was more correct than the code. The only test that kills it is one that expects `1.0010` to be rejected, which needs the fix.
- The database already stopped the wrong value: `set_planned_hours` rejects a value that `round(p_planned_hours, 2)` would change. So nothing wrong was saved. But the overseer saw the generic save error instead of "Planned hours can have at most two decimal places.", and the server log got a "Setting planned hours failed" line.
- Fixed test first, with Ziye's approval:
  - `88e91ea test:` rejects `1.0010` and `2.0050`, and keeps `1.5`, `1.25` and `1.2500` accepted. It failed with `{ ok: true, value: 1.001 }`.
  - `8efd14e fix:` the check is now `/\.\d{2}\d*[1-9]\d*$/`, and the comment states the rule: without its trailing zeros, the number may have at most two decimal places.
  - `237c111 test:` rejects `1.0005`, which kills a mutant of the new pattern (`\d*` to `\D*`).

## Tests added

Each test checks behavior the code already promised, and each one killed at least one surviving mutant.

| Test file | What the new test checks | Mutant it kills |
| --- | --- | --- |
| planned-hours.test.ts | `1.0010`, `2.0050` and `1.0005` are rejected; `1.5`, `1.25` and `1.2500` accepted | the `$` and `\D*` regex mutants (see "Bug found") |
| project-digest.test.ts | a current member's entries are not marked as from a removed member | `member.removed === true` to `true` |
| project-digest.test.ts | a member listed twice gets one alias | `aliases.has(...)` to `false` |
| project-digest.test.ts | an empty meeting field is left out of the digest | `value === ""` to `false`, and `""` to another string |
| project-digest.test.ts | an entry of an unknown type is described as Other | `"Other"` to `""` (was no coverage) |
| project-digest.test.ts | `restoreMemberNames` matches an alias with pattern characters, such as `.` and `+`, only as written | `escapeRegExp`'s `"\\$&"` to `""`, added by #140 |
| digest-prompt.test.ts | the user message is the request line, then the data block on its own lines | the request line to `""`, and `"\n"` to `""` |
| digest-prompt.test.ts | the system prompt asks for a short plain-text digest under 250 words (PRD: a short written summary) | two prompt lines to `""` (static, found with `ignoreStatic: false`) |
| uuid.test.ts | an array or object that reads as a UUID is rejected | `typeof value === "string"` to `true` |
| sort-entries.test.ts | same-day entries come out newest first even when they arrive that way | `a.entry_date !== b.entry_date` to `true` |
| credentials.test.ts | an email of exactly 254 characters is accepted | `>` to `>=` on the length limit |
| credentials.test.ts | an email with a space inside it is rejected | the email shape's `^` or `$` anchor dropped |
| entry-validation.test.ts | a date with text before or after it is not a valid date | the date pattern's `^` or `$` anchor dropped |
| entry-validation.test.ts | a link that starts with a control character is rejected (the URL parser would skip it, but it would be saved) | the web address pattern's `^` anchor dropped |
| iso-date.test.ts (new file) | `2026-01` and `2026` are not dates, with other valid and invalid cases | the shape check removed: JavaScript's date parser alone accepts `2026-01` |
| report-detailed.test.ts | a link that only contains a web address stays plain text (CLAUDE.md, A03) | the `^` anchor of `isWebLink` dropped |
| report-detailed.test.ts | a meeting with no attendees has no Attendees line | `if (entry.attendees)` to `true` |
| report-summary.test.ts | the note says the totals count only contributors with planned hours set | the note's last line to `""` |
| report-summary.test.ts | an entry of an unknown type is left out of the totals | none: this mutant is equivalent (below), but the behavior had no test |

No existing test was changed or removed. After the rebase onto #140, this branch's four `buildDigestInput` tests use #140's fixed aliases (`M-AAAAAA` and so on) in place of `Member 1`, and the unknown-type test no longer checks the hours: since #140 they come from separate author and hours rows, which carry no type.

## Equivalent mutants (37)

No input can tell these from the real code.

| Location | Mutant | Why it is equivalent |
| --- | --- | --- |
| auth-routes.ts:12 (2) | `pathname.length > 1` to `true`, or to `>= 1` | The only path of length 1 ending in `/` is `/` itself. Trimmed it is `""`; neither `/` nor `""` is a public path, so the redirect is the same. |
| contribution-summary.ts:47, 48; entry-filters.ts:36, 37 (4) | `range.from !== undefined` to `true` (and `to`) | A string compared with `undefined` by `<` or `>` is always false, so the check returns the same. |
| contribution-summary.ts:63 | tie-break `a.index - b.index` to `a.index + b.index` | `Array.prototype.sort` is stable and the list is already in index order, so ties keep index order with either comparator. In V8 the result was the same for every case tried, from 2 to 29 tied contributors, and the existing test `[34, 33, 33]` passes under both. |
| entry-filters.ts:108, 109; report-range.ts:27, 28 (8) | `x !== ""` to `true`, or `""` to `"Stryker was here!"` | The next check, `isIsoDate(x)`, is false for `""` anyway. |
| entry-types.ts:46 | `typeof value === "string"` to `true` | `ENTRY_TYPES.includes(value)` is false for anything that is not one of the strings. |
| entry-validation.ts:35, 36 (2) | the month or the day check to `true` | `Date.UTC` only moves the month when the day overflows, which also changes the day, and only moves the year when the month is over 12, which also changes the year. So the other two checks catch every case these would. |
| entry-validation.ts:56 | `/\.\d{3,}$/` to `/\.\d{3,}/` | The hours already passed `^-?(\d+\|\d*\.\d+)$`, so the digits after the point run to the end. |
| entry-validation.ts:94 | `url.protocol === "http:" \|\| ...` to `true` | The link already matched `^https?://`, so the parsed protocol is always `http:` or `https:`. |
| entry-validation.ts:123 | `checkedType.type === null` to `false` | A null type always comes with a message, so `errors` is not empty. The check is there for TypeScript. |
| invite-code.ts:14 | `/\s+/g` to `/\s/g` | With the `g` flag, both remove every space. |
| iso-date.ts:3 (2) | the shape pattern's `^` or `$` dropped | The date parser and the `toISOString().startsWith(value)` check reject the extra text (tried `x2026-01-05`, `12026-01-05`, `+2026-01-05`, `2026-01-05x`, `2026-01-05Z`). Removing the whole check is killed (`2026-01`). |
| planned-hours.ts:34 | the new pattern's `$` dropped | The text already matched the hours pattern, so `\d*` at the end reaches the last digit either way. |
| project-digest.ts:201, 222 (2, no coverage) | `?? ""` to another string | Unreachable: every entry passed `aliases.has(author_id)`, and every contributor comes from `members`, so the alias is always there. |
| report-document.ts:207, 209 (2) | an unknown-type entry, or a made-up string, passed on to `summarizeContributions` | `summarizeContributions` skips an entry whose type is not listed or whose author is not a contributor (contribution-summary.ts:140, 104), so the totals are the same. |
| report-document.ts:119 | the table layout's name `"ontrackTable"` to `""` | The name is only used through the constant, in the table and in the layouts the loader registers, so both change together. |
| report-file-name.ts:15 (2) | `^-+` to `^-`, or `-+$` to `-$` | The replace before it turns each run of other characters into one dash, so there is never more than one dash at either end. |
| sort-entries.ts:16 | `<` to `<=` | Only reached when the two dates differ. |
| summary-members.ts:26, 27 (3) | `value === undefined` to `false`; `typeof value === "number"` to `false`; `"number"` to `""` | `Number(undefined)` is `NaN`, which the finite check then turns into null; `Number` of a number is that number. |
| visibility.ts:100 | `userId !== targetUserId` to `true` | Memberships have the primary key `(project_id, user_id)`, so a user has one role per project. The overseer's own role is `overseer`, so the check that the target is a `contributor` already refuses it. |

## Left alone

These survive but are not equivalent. A test for them would check how the code is written, not a rule.

**Presentation of the PDF reports (46, report-document.ts).** Style names (`label`, `meta`, `note`, `empty`, `tableHeader`), the styles themselves (sizes, colors, italics, bold), margins, column widths, the brand line's width and margin, the bold total row, the link color, and the bold entry heading's margin. The PRD asks for a summary and a detailed report with given contents; their contents, order, links and the page and table layout that `report-layout.test.ts` already pins are all tested. Pinning every margin would only copy the values into the tests.

**Blank lines in the digest prompt (5, digest-prompt.ts:10, 12, 14, 19, 21).** The `""` lines between the prompt's paragraphs, and the `"\n"` that joins them. The prompt's instructions are tested; its layout is not behavior.

**Years 0000 to 0099 in an entry's date (2, entry-validation.ts:34).** `isCalendarDate` builds the date with `Date.UTC`, which reads a year below 100 as 1900 plus that year, so the year check fails and `0050-06-15` is "Enter a valid date.". The mutants (the year check to `true`, and `&&` to `||` before the month check) accept that date. Nobody logs work in year 50, and the current answer is a reasonable one, but it comes from how `Date.UTC` works, not from a rule. A test would pin that quirk, so there is none.

## npm audit

Stryker adds 2 moderate advisories (5 entries in `npm audit`, counting the packages that depend on them). We are not fixing them, adding overrides or running `npm audit fix`.

- **What:** `minimatch` 10.2.6, which `@stryker-mutator/core` pins with `~10.2.4`, and `qs` 6.15.1, which `typed-rest-client` pins exactly. Both are moderate, and there is no fix within the versions Stryker allows. The `minimatch` 11.0.9 entry under `typescript-eslint` was already on `main`, as a low advisory, and has nothing to do with this change.
- **Why they are left:** Stryker is a dev dependency that runs only on our own machines and is never part of the deployed app. Both advisories are denial of service or inexact matching, which need untrusted input; Stryker reads only our own config and code. `typed-rest-client` is only used to upload to the Stryker Dashboard, and we only make local reports. CI's `npm audit --audit-level=high` still passes.
- **Later:** upgrading Stryker once a release includes the fixes will clear them.

# OnTrack

A shared contribution log for teams. Overseers create projects and share an invite code; Contributors join and log entries (date, hours, type, details, optional link). Built for CS6983 AI Coding, Fall 2026, Project 3.

**Live app:** https://on-track-gamma-two.vercel.app

**Demo video:** [Watch the OnTrack demo](https://drive.google.com/file/d/18Lcn77X8DRX1TqD5wB-YSzcqYRxSuoA5/view?usp=sharing)

**Blog post:** [Two humans, one Claude: building a team app with guardrails, not just prompts](https://dev.to/barbara_louyakis_e001e3b9/two-humans-one-claude-building-a-team-app-with-guardrails-not-just-prompts-28d3) on dev.to

**Who it is for:** any group that needs a shared record of its work, such as class project teams, workplace teams, clubs and volunteer groups. A project has two roles. **Contributors** log entries and read their project's log. The **Overseer** creates the project, shares its invite code and reads everything in it. Nobody sees a project they do not belong to.

The product spec is in [`docs/PRD.md`](docs/PRD.md). Conventions and the testing strategy are in [`CLAUDE.md`](CLAUDE.md).

**On this page:** [Architecture](#architecture) · [Getting started](#getting-started) · [Environment variables](#environment-variables) · [Commands](#commands) · [Testing](#testing) · [CI](#ci) · [Deployment](#deployment) · [Claude Code setup](#claude-code-setup) · [Database](#database) · [Security gates](#security-gates) · [Known issues](#known-issues) · [License](#license)

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Supabase (PostgreSQL and Auth), Vitest, Playwright.

## Architecture

```mermaid
flowchart TB
  subgraph browser["Browser"]
    ui["Pages and forms<br/>React, mostly rendered on the server"]
  end

  subgraph vercel["Vercel: the Next.js 16 server"]
    proxy["proxy.ts<br/>refreshes the session, redirects signed-out visitors"]
    pages["Server Components<br/>home, project log, sign-in, sign-up"]
    actions["Server actions<br/>auth, projects, entries"]
    digest["Route handler<br/>POST /api/digest/[projectId]"]
    lib["src/lib: pure rules<br/>visibility, validation, filters, summary"]
  end

  subgraph supabase["Supabase: the hosted project"]
    auth["Auth<br/>accounts, sessions, email confirmation"]
    db[("PostgreSQL<br/>projects, memberships, entries<br/>Row Level Security on every table")]
  end

  ui -->|"page requests and form posts"| proxy
  proxy --> pages
  proxy --> actions
  proxy --> digest
  digest -->|"same checks, then read as the signed-in user"| db
  proxy -->|"checks the session"| auth
  pages -->|"1. ask the rules"| lib
  actions -->|"1. ask the rules"| lib
  pages -->|"2. read as the signed-in user"| db
  actions -->|"2. write as the signed-in user"| db
  actions -->|"sign up, sign in, sign out"| auth

  anthropic["Anthropic API<br/>Claude Haiku 5.5, through the Agent SDK"]
  digest -->|"recent entries as data, no tools"| anthropic

  subgraph cicd["GitHub: CI/CD"]
    pr["Pull request"]
    ci["GitHub Actions<br/>lint, type check, tests, end-to-end, npm audit, Gitleaks"]
    review["AI review, then the partner's review"]
    preview["Vercel preview deploy"]
    main["Merge to main"]
    prod["Vercel production deploy"]
    pr --> ci
    pr --> review
    pr --> preview
    ci --> main
    review --> main
    main --> prod
  end

  prod -.->|"deploys"| vercel
  preview -.->|"deploys a copy"| vercel
```

- **Access is enforced twice.** Server code asks the rules in `src/lib/` before it reads or writes, and Row Level Security in the database enforces the same rules again. A page or an action that forgot its check would still get nothing from another project.
- **The rules are pure functions.** Everything in `src/lib/` takes plain data and returns plain data, with no React, Next.js or Supabase in it, so each rule has unit tests that need no server.
- **Every query runs as the signed-in user.** The server uses the user's own session with the publishable key. No secret or service-role key is in the app.
- **The proxy is only a first filter.** It refreshes the session and redirects signed-out visitors. Pages and actions check the session again themselves.
- **Vercel does the deploys.** GitHub Actions runs the checks; Vercel's GitHub integration builds a preview for each pull request and deploys `main` to production.

## Prerequisites

- Node 26 (see `.nvmrc`) and npm
- Docker Desktop, running, for the local Supabase stack

## Getting started

```bash
npm install
npx supabase start     # starts the local Supabase stack and prints its URL and keys
npx supabase db reset  # applies the migrations, then loads supabase/seed.sql
```

Create `.env.local` in the repo root (see the next section), then:

```bash
npm run dev            # http://localhost:3000
```

Stop the local stack with `npx supabase stop`.

### Signing in

Signed-out visitors are sent to `/sign-in`. From there you can:

- **Create an account** at `/sign-up` with an email and a password of at least 8 characters. A new account is not in a project yet, so its home page lists none until it creates or joins one.
- **Sign in as the seeded contributor** that `supabase/seed.sql` creates, a member of "Demo Project". Its email and password are in that file and exist only in a locally seeded database. If sign-in fails, run `npx supabase db reset`.

The local Supabase stack signs a new account in straight away. A Supabase project that confirms email addresses shows "Check your email to confirm your account, then sign in. If it isn't in your inbox within a few minutes, check your spam or junk folder." instead.

### Account and passwords

- **Account** in the menu (`/account`) shows your email and changes your password. It asks for the current password first.
- **Forgot password?** on the sign-in page (`/forgot-password`) emails a reset link. The page gives the same answer whether or not the address has an account. The link goes to `/auth/reset`, where **Continue to reset your password** signs you in for `/reset-password`, which names the account and lets you choose a new password. Opening the link alone signs nobody in, so an email link scanner or another site can't use it up or sign you into someone else's account. The link works in any browser, not only the one that asked for it, so it can be opened on a phone. Each link works once, within an hour of being sent, and the reset page works for 15 minutes after the link is opened.
- **Locally**, the email goes to Mailpit at http://127.0.0.1:54324, not to a real inbox. `supabase/config.toml` allows the reset link from ports 3000 and 3100, requires the current password for a change, and sends the reset email from `supabase/templates/recovery.html`. After a change to that file, run `npx supabase stop` and `npx supabase start`. Changing a seed account's password lasts until the next `npx supabase db reset`.

### Projects

The home page lists the projects you belong to, with your role in each. Each project has its own page at `/projects/<id>`.

- **Create a project** from the home page. You become its overseer, and its page shows an invite code to share.
- **Join a project** by entering its invite code on the home page. You become a contributor.

Only the overseer sees a project's invite code. A project you are not a member of looks the same as one that does not exist.

### Project digest

Any member can press **Get digest** on a project's page for a short AI-written summary of the last 7 days, up to 2 times per project per day. **To write it, the recent entries and each contributor's planned and logged hours are sent to an external AI provider (Anthropic).** Each member is named by an alias instead of their name or email address, and an entry's link field is left out. Everything typed into an entry's details, attendees, decisions and action items, including names, email addresses and links, is sent as written. At most the newest 60 recent entries are sent, and long fields are shortened first. Older entries' text is not read; only their hours are, to total each contributor's logged hours.

The digest has one known risk: a member could write entry text telling the model to credit something to another member's alias, and when the server puts the names back, the digest would show that member's name on it. The system prompt is the only guard against this.

## Environment variables

Put these in `.env.local`. The file is ignored by git; never commit it.

| Variable                               | Value                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | The API URL printed by `npx supabase start` (or `npx supabase status`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key printed by the same command                        |

Both are safe to expose to the browser. Access to data is controlled by Row Level Security in the database, not by keeping these values secret.

The project digest needs one more variable, which is a secret and stays on the server:

| Variable            | Value                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | An Anthropic API key for the digest's model (Claude Haiku 5.5). Never prefix it with `NEXT_PUBLIC_`. |

Without it the app works as before, and **Get digest** says the digest is not available. The digest runs Claude Code through the Claude Agent SDK, which needs the SDK's native binary for the server's platform at run time. On Vercel that also needs `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` at build time, which adds the binary to the digest's function (see [Known issues](#known-issues)).

## Commands

```bash
npm run dev          # development server
npm run build        # production build
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests (Playwright), see below
npm run test:coverage # unit tests with a coverage report in coverage/
npm run test:mutation # mutation testing of src/lib/ (Stryker), report in reports/mutation/
npm run lint         # ESLint
npm run format       # format the code with Prettier
npm run format:check # check formatting without changing files (CI runs this)
npm run typecheck    # type check
```

## Testing

| Layer       | Tool                  | What it covers                                                                   | Run it                                               |
| ----------- | --------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Unit        | Vitest                | The pure rules in `src/lib/`, written test first                                 | `npm test`                                           |
| Integration | Vitest                | Server actions, the digest route and pages, with the database mocked             | `npm test`                                           |
| Component   | React Testing Library | Forms, and what each role sees                                                   | `npm test`                                           |
| Database    | pgTAP                 | What the database enforces itself: Row Level Security and the database functions | `npx supabase test db` (local stack, not in CI yet)  |
| End-to-end  | Playwright            | Full paths through a production build                                            | `npm run test:e2e`                                   |
| Mutation    | Stryker               | Whether the tests notice a changed behavior in `src/lib/`                        | `npm run test:mutation` (about 4 minutes, not in CI) |

`npm run test:coverage` prints a coverage table and writes an HTML report to `coverage/`. CI uploads the same report on every run.

**Coverage:** 96.66% of lines overall (96.59% statements, 94.29% branches, 93.1% functions), with 663 tests, on Dec 4. Every file in `src/lib/` is at 100%.

**Mutation score:** 93.07% of 1298 mutants in `src/lib/` detected on Dec 11, on `main` at ec69814 (89.53% on the first run, with a different setting; 91.16% on the first run with the final one, both on 52a9170). Of the 90 still alive, 37 are equivalent, 51 change only how a report or the digest prompt is laid out, and 2 differ only for dates before the year 100. Mutation testing found one bug, now fixed. The score predates #144, so it leaves out that PR's changes to `src/lib/`. The write-up is in [docs/mutation-testing.md](docs/mutation-testing.md).

`npm run test:coverage` fails, and so does the `test` job in CI, when coverage drops below 70% overall or below 95% in `src/lib/`, for any of lines, statements, branches or functions. Both are measured over all their files together, not file by file. The thresholds are in `vitest.config.mts`. `npm test` runs without coverage, so it does not check them.

## End-to-end tests

The end-to-end tests live in `e2e/` and run with [Playwright](https://playwright.dev/) against a production build, never `next dev`. Vitest does not pick them up. The first test covers the contributor path: the seeded contributor signs in, adds an entry to "Demo Project", and sees it in the project log. The second posts an invalid entry before the page hydrates (the app's JavaScript bundles are blocked) and checks that nothing is saved. The third covers the overseer path: the seeded overseer signs in, opens the dashboard of "Overseen Demo Project", checks the contributor's logged hours, share and entry counts, and sets their planned hours. The fourth covers removing a contributor (#81), with a contributor and project of its own ("Membership Demo Project") so it never races the others: the overseer removes the contributor, once keeping the invite code and once replacing it; the contributor loses the project, the old code is refused, rejoining with the current code brings them back with their entry no longer marked "(removed)", and the overseer replaces the code.

One-time setup:

```bash
npx playwright install chromium   # downloads the browser Playwright drives
```

Each run:

1. Start the local Supabase stack and load the seed, as in [Getting started](#getting-started) (`npx supabase start`, then `npx supabase db reset` if the seeded contributor or overseer is missing).
2. Set the two variables from [Environment variables](#environment-variables). The build reads them, so they must be set before it starts.
3. Run the tests:

```bash
npm run test:e2e
```

CI starts the stack with Supabase CLI 3.4.0 (pinned in the `e2e` job of `.github/workflows/ci.yml`). `npx supabase` fetches the latest CLI, so if a local run behaves differently from CI, run that version with `npx supabase@3.4.0`.

Playwright runs `npm run build`, then `npm start` on port 3100, so a dev server on port 3000 can keep running. If something is already listening on port 3100, Playwright reuses it instead of building, so stop any old `npm start -- -p 3100` first if you want a fresh build. When a test fails, Playwright prints the failing step and writes a snapshot of the page to `test-results/`. In CI it also uploads an HTML report as the `playwright-report` artifact.

Each run adds one entry to "Demo Project" with details unique to that run, so entries build up in your local database, and sets the contributor's planned hours on "Overseen Demo Project" to a new value. `npx supabase db reset` clears both.

## CI

Every pull request goes through eight stages. GitHub Actions runs the first six, and Vercel runs the two deploys.

| Stage                         | What runs                                                          | Where                                                      |
| ----------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| 1. Lint                       | ESLint, and the Prettier check                                     | `lint` job in `ci.yml`                                     |
| 2. Type check                 | `next typegen`, then `tsc --noEmit`                                | `typecheck` job in `ci.yml`                                |
| 3. Unit and integration tests | Vitest with coverage, failing below the [thresholds](#testing)     | `test` job in `ci.yml`                                     |
| 4. End-to-end tests           | Playwright against a production build and the local Supabase stack | `e2e` job in `ci.yml`                                      |
| 5. Security scan              | `npm audit` at the high level, and Gitleaks over the whole history | `audit` and `gitleaks` jobs in `ci.yml`                    |
| 6. AI review                  | Claude reviews the pull request with the C.L.E.A.R. framework      | `ai-review.yml`                                            |
| 7. Preview deploy             | Vercel builds the pull request and comments its URL                | Vercel's GitHub integration, see [Deployment](#deployment) |
| 8. Production deploy          | A merge to `main` deploys to production                            | Vercel's GitHub integration                                |

`ci.yml` also has an `install` job and a `build` job. A pull request cannot merge until `install`, `lint`, `typecheck`, `test`, `build`, `audit` and `e2e` pass and the other partner has approved it.

GitHub Actions runs two workflows.

- **`ci.yml`** runs on every pull request and every push to `main`: lint and format check, type check, tests with coverage, build, `npm audit`, the end-to-end tests (the `e2e` job, which starts the local Supabase stack in the runner), and the Gitleaks secret scan.
- **`ai-review.yml`** has Claude review the pull request and post its findings as PR comments (inline comments plus one summary). It reviews with the C.L.E.A.R. framework (Context, Logic, Evidence, Architecture, Risk), with the `CLAUDE.md` conventions filed under each letter, and labels each comment with [Conventional Comments](https://conventionalcomments.org/) plus its C.L.E.A.R. letter (for example `issue (blocking, Risk):`). It runs when a pull request is opened, reopened, or marked ready for review; drafts are skipped. To review again after new pushes, post a comment on the pull request that starts with `@claude review`. Only the repo owner, members, and collaborators can trigger it, and a new run cancels one still in progress for the same pull request. The comment trigger only works once the workflow is on `main`. Pull requests from forks are not reviewed, even on an `@claude review` comment, so open them from a branch in this repo.

All eight `ci.yml` jobs (`install`, `lint`, `typecheck`, `test`, `build`, `audit`, `e2e` and `gitleaks`) are required checks in the `main` ruleset, so a pull request cannot merge until they pass. A new job becomes required only when the repo owner adds it to the ruleset (Settings → Rules → Rulesets), and a check can only be picked there after it has run once.

The `e2e` job needs no secrets: it uses the local stack's default URL and publishable key.

The AI review needs an `ANTHROPIC_API_KEY` repository secret (Settings → Secrets and variables → Actions), which the repo owner adds. The key is never stored in the repo.

## Deployment

The app runs on [Vercel](https://vercel.com/), with a hosted Supabase project behind it. Production is at https://on-track-gamma-two.vercel.app.

- **Preview per pull request.** Vercel builds every push to a pull request and posts the preview URL in a comment on the PR. It also reports a `Vercel` status on the commit.
- **Production on merge.** A merge to `main` deploys to production.
- **Environment variables.** The two Supabase variables from [Environment variables](#environment-variables) are set in the Vercel project for Production and Preview, with the hosted project's URL and publishable key. The digest also needs `ANTHROPIC_API_KEY` and `VERCEL_SUPPORT_LARGE_FUNCTIONS=1`, which both environments have (see [Known issues](#known-issues)). Nothing is committed. The build reads them, so a change needs a new deploy.
- **One hosted database.** Production and the previews use the same hosted Supabase project, so data created in a preview is real data. Row Level Security applies to both.
- **No demo account.** `supabase/seed.sql` is for the local stack only and is never loaded into the hosted project.
- **Accounts.** The hosted project confirms email addresses: after signing up, follow the link in the email, then sign in. It signs tokens with an asymmetric key, so the app verifies a session without calling Supabase on every request.
- **Password reset settings.** In the hosted project's dashboard, under Authentication, then URL Configuration, the Redirect URLs list must include exactly `https://on-track-gamma-two.vercel.app/auth/reset`. Do not add a wildcard such as `https://*.vercel.app/**`: anyone can ask Supabase for a reset email with any allowed redirect, so a wildcard that matches someone else's Vercel app would send them a user's reset code. Reset links therefore work on production only, not on previews. Without it, Supabase sends the reset link to the Site URL instead, and the reset fails. Under Authentication, then Sign In / Providers, then Email, turn on the setting that requires the current password to change it, and set the minimum password length to 8, both to match `config.toml`. Under Authentication, then Emails, then Templates, then Reset password, the link must be `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`, as in `supabase/templates/recovery.html`, not the default `{{ .ConfirmationURL }}`: the default link works only in the browser that asked for it. Change the template only after the code that verifies `token_hash` links is deployed. Reset emails use the same mail sender as sign-up confirmations.

### Migrations on the hosted database

Vercel does not run migrations. After a pull request that adds a file to `supabase/migrations/` is merged, the repo owner applies it from an up-to-date `main`:

```bash
npx supabase link --project-ref <project-ref>   # once per checkout
npx supabase db push --remote --dry-run         # lists what would be applied
npx supabase db push --remote
```

Do not pass `--include-seed`. Until a merged migration is pushed, production runs new code against the old schema, so push it right after the merge. A preview of a pull request that adds a migration has the same problem until then.

## Claude Code setup

The repo carries its own Claude Code configuration, so a session started in it works the way we do. Start `claude` inside the repo or one of its worktrees: the skills and hooks do not load from a folder above it.

### CLAUDE.md

[`CLAUDE.md`](CLAUDE.md) holds the conventions, the architecture decisions, the testing strategy, the security notes and what never to do. It pulls in [`AGENTS.md`](AGENTS.md) and [`docs/PRD.md`](docs/PRD.md) with `@` imports, so the product rules are always in context.

### Skills

Two custom skills are in `.claude/skills/`. Each is at version 2, with version 1 kept beside it in `versions/v1.md`.

| Skill                  | What it does                                                                                                                                                                                                                         | Write-up and session logs                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| `/add-feature <issue>` | Takes one GitHub issue to a pull request, test first: it reads the issue, writes a plan, waits for approval, commits a failing test before each piece of code, waits again before the push, and opens the PR with the AI disclosure. | [`docs/skills/add-feature/`](docs/skills/add-feature/) |
| `/log`                 | Turns a pasted Slack thread into entries in [`docs/communication-log.md`](docs/communication-log.md) and standup files, and can correct an existing entry.                                                                           | [`docs/skills/log/`](docs/skills/log/)                 |

### Hooks

`.claude/settings.json` registers three hooks. Their scripts are in `.claude/hooks/`, and evidence of each one firing is in [`docs/hooks/`](docs/hooks/).

| Hook           | When                               | What it does                                                                                                                  |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Guard          | Before a tool runs (PreToolUse)    | Blocks reading env files, editing `AGENTS.md`, `package-lock.json` or `node_modules/`, pushing to `main`, and any force push. |
| Format on edit | After an edit (PostToolUse)        | Runs Prettier on the file that was just changed.                                                                              |
| Tests on stop  | When Claude finishes a turn (Stop) | Runs the unit tests if anything outside `docs/` changed, and sends a failure back to be fixed.                                |

### Sub-agent

`.claude/agents/security-reviewer.md` is a read-only reviewer for security problems: membership checks, Row Level Security, validation on the server, secrets, and the OWASP top 10 risks that apply here. `CLAUDE.md` says when to run it, and its runs are in [`docs/agents/`](docs/agents/).

### MCP servers

`.mcp.json` shares two MCP servers with everyone who opens the repo in Claude Code. Claude Code asks you to approve each one the first time it starts in the repo, and `/mcp` shows whether each is connected. Neither stores a key in the repo.

| Server       | What it does                                                                                                                                                                                                    | How it connects                                                                                                                                         | Setup guide                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `playwright` | [Playwright MCP](https://github.com/microsoft/playwright-mcp) lets Claude drive a real browser against the running app: navigate, fill in forms, click, read the page, take screenshots, read console messages. | Runs locally, pinned to `@playwright/mcp@0.0.86`, with `--isolated` so the browser profile stays in memory. It needs no keys.                           | [`docs/hw5/playwright-mcp-setup.md`](docs/hw5/playwright-mcp-setup.md)         |
| `vercel`     | [Vercel MCP](https://vercel.com/docs/agent-resources/vercel-mcp) lets Claude read the app's deploys, their build output and production's runtime logs and errors.                                               | Remote, over HTTP at `https://mcp.vercel.com`. You sign in to Vercel with OAuth through `/mcp`, and Claude Code keeps the credentials outside the repo. | [`docs/hw5/barbara/vercel-mcp-setup.md`](docs/hw5/barbara/vercel-mcp-setup.md) |

The Vercel server has the access of the Vercel account that signs in, and the `on-track` project is in the `blouyakis` account, so it is of use only from that account; anyone else can decline it. It also offers tools that deploy or change settings. None of its tools are in the allow list, so Claude Code asks before each call; approve read-only tools only. Each guide also says how to turn its server off.

## Database

The schema lives in `supabase/migrations/`. Add a change with `npx supabase migration new <name>`, then run `npx supabase db reset` to rebuild the local database from all migrations. To apply a new migration without losing local data, run `npx supabase migration up`.

Database tests live in `supabase/tests/database/` and cover the rules the database enforces itself, such as who can create or join a project. Run them against the local stack with `npx supabase test db`. They run in a transaction that is rolled back, and they are not part of CI yet.

## Security gates

Four gates check every change. `CLAUDE.md` has the OWASP top 10 notes for this app.

| Gate                  | What it does                                                                                                                                    | Where                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 1. Secrets            | Gitleaks refuses a commit that adds a key, a token or a password. The same scan runs over the whole history in CI. It is a required check.      | `.githooks/pre-commit`, `.gitleaks.toml`, and the `gitleaks` job in `.github/workflows/ci.yml` |
| 2. Dependencies       | `npm audit --audit-level=high` fails the build on a known vulnerability. It is a required check.                                                | The `audit` job in `ci.yml`                                                                    |
| 3. Security review    | The `security-reviewer` sub-agent reads a pull request for access-control, database, validation and secrets problems before it is marked ready. | `.claude/agents/security-reviewer.md`, with its runs in `docs/agents/`                         |
| 4. Definition of Done | Each issue carries security acceptance criteria, and a change is not done until they are met.                                                   | "Definition of done" in `docs/PRD.md`, and the issue template in `.github/ISSUE_TEMPLATE/`     |

Two more layers sit beside the gates: the Claude Code guard hook, which blocks reading env files and pushing to `main`, and Row Level Security in the database.

### Set up the secrets hook

Once per clone. Worktrees of the same clone share the setting.

```bash
brew install gitleaks                  # macOS; other systems: https://github.com/gitleaks/gitleaks#installing
git config core.hooksPath .githooks
```

From then on `git commit` scans the staged changes and stops if it finds a secret. If Gitleaks is not installed, the hook stops the commit and says so. A made-up value that a test needs goes in `.gitleaks.toml`, in the same pull request. A test of the hook is in `docs/security/gitleaks-hook-test.txt`.

## Known issues

### Rejected entry posted before JavaScript loads shows a Next.js error in `next dev` ([#11](https://github.com/blouyakis/on-track/issues/11))

If the entry form is submitted before the page has hydrated (or with JavaScript off) and the server rejects the entry, `next dev` shows `InvariantError: Received an underlying cookies object that does not match either cookies or mutableCookies. This is a bug in Next.js.` Nothing is saved, and a reload recovers.

- **Only in development.** A production build (`npm run build` then `npm start`) does not throw. It shows the server's error message only once the page has hydrated; before that, see the next known issue.
- **Cause (Next.js 16.4.6):** a form posted without JavaScript always re-renders the page, but Next.js leaves the request in its "action" phase when the action did not revalidate anything. `cookies()` then trips a dev-only check. A rejected `createEntry` returns early without calling `refresh()`, so it hits this path; a saved entry calls `refresh()` and does not.
- **Upstream:** reported as [vercel/next.js#101000](https://github.com/vercel/next.js/issues/101000) and [#101002](https://github.com/vercel/next.js/issues/101002), both closed without a fix.
- **Workaround:** none in the code. Test the before-hydration path against a production build. Calling `refresh()` on rejected submissions would hide the error in dev, but it re-renders the page on every rejected submission, so we have not done it.

### Before hydration, a form's result is not shown, and with JavaScript off signed-in pages stay on "Loading…" ([#14](https://github.com/blouyakis/on-track/issues/14))

Both happen in a production build.

- **JavaScript off:** every signed-in page streams its content through a Suspense boundary. The content arrives in a hidden element that only React's inline script reveals, so with JavaScript off the page shows "Loading…" and its forms cannot be used.
- **Posted before hydration** (inline scripts have run, the app's bundles have not loaded): the form posts and the server validates it as usual. A rejected entry is not saved, but the page that comes back shows the form in its initial state, with no error. The same goes for "Entry added." after a saved entry. Once the page hydrates, the result appears.
- **Cause (Next.js 16.4.6):** under `cacheComponents` the project page is partially prerendered, so Next.js answers the form post by resuming the prerender. React's resume API takes no form state, so `useActionState` renders its initial state, and the action's result is only in the RSC payload that hydration applies. The response carries `x-nextjs-prerender: 1`, and the posted and rendered `$ACTION_KEY` match, so the form's wiring is not the cause.
- **Workaround:** none planned. The end-to-end test `e2e/rejected-entry-before-hydration.spec.ts` checks the part that does work: an invalid entry posted before hydration is rejected and nothing is saved.

### The project log and the PDF reports read at most 1000 entries ([#112](https://github.com/blouyakis/on-track/issues/112))

The project page reads a project's entries in one request, and the Supabase API returns at most 1000 rows per request (`max_rows` in `supabase/config.toml`). In a project with more than 1000 entries, the log shows only the newest 1000, with no warning, and its filters search only those. The PDF reports are built from the same entries, so they would be incomplete too.

- **Not affected:** the overseer dashboard and the project digest read the entries page by page, so their totals are complete.
- **Not planned for this project.** A class project team is very unlikely to reach 1000 entries in one project, so we have left it as a known issue. Fixing it means reading the entries page by page on the project page as well.

### The project digest needs Vercel's Large functions ([#48](https://github.com/blouyakis/on-track/issues/48))

The digest is built with the Claude Agent SDK, which starts Claude Code as a native binary from a per-platform package (`@anthropic-ai/claude-agent-sdk-linux-x64` on Vercel). That binary is about 414 MB unpacked, more than a Vercel function's standard 250 MB limit.

- **What the config does:** the digest runs in its own route handler, `POST /api/digest/[projectId]`. When `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` is set at build time, `next.config.ts` adds the binary to that route's function only, with `outputFileTracingIncludes`. Next.js matches that key as "contains", so the route sits at a path no other route contains. Without the variable the binary is left out of every function.
- **Checked in local builds** (reading `.next/server/app/**/*.nft.json`):
  - **Without the variable:** the digest route traces about 6.5 MB, which is the SDK's JavaScript and no binary.
  - **With it** (and the darwin-arm64 package in place of linux-x64): about 405 MB.
  - **The other functions** are the same both ways: the project page about 3.3 MB, the dashboard about 2.4 MB, and none of them has the SDK.
- **Why a route handler:** a server action runs in the function of the page that uses it, so the binary would go to the project page and, through "contains", to the dashboard. The route handler checks the session and the membership itself, answers only `POST`, is never cached (`Cache-Control: no-store`), and refuses a request whose `Origin` is not the app's own (403), the check a server action would have made for us.
- **What Vercel needs:** [Large functions](https://vercel.com/docs/functions/limitations) (beta, up to 5 GB), which need fluid compute with Active CPU. This project existed before them, so it opts in with `VERCEL_SUPPORT_LARGE_FUNCTIONS=1`. The same variable tells `next.config.ts` to add the binary.
  - **Without the variable:** the build leaves the binary out, so a deploy cannot fail on the function's size. **Get digest** says it is not available, and nothing counts.
  - **With it but without Large functions:** the digest route would be over the limit, and Vercel would fail the whole build.
  - **Verified on Preview** by Barbara on Dec 9, 2026: with `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` on the Hobby plan, the digest function is about 199 MB compressed (about 401 MB uncompressed), and **Get digest** works.
  - **Verified on Production** by Barbara on Dec 10, 2026: it has both `ANTHROPIC_API_KEY` and `VERCEL_SUPPORT_LARGE_FUNCTIONS=1`, and **Get digest** works.
  - **Don't set `VERCEL_ANALYZE_BUILD_OUTPUT`.** With it, the build failed on the 250 MB limit; it passed again once the variable was removed.
- **Where the binary is missing:** **Get digest** says "The digest is not available right now. Try again later." Nothing is sent, and the attempt does not count toward the daily limit. The rest of the page works as usual.
- **Locally:** `npm run dev`, or `npm run build` then `npm start`, works on any machine where `npm ci` installed the binary.
- **If Large functions cannot be used:** replace the one call in `src/app/digest-agent.ts` with a single Messages API request through `@anthropic-ai/sdk`. Everything else (the checks, the limit, the prompt) stays as it is.

## License

OnTrack is released under the [MIT License](LICENSE).

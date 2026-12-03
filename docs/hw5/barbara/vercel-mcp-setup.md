# Vercel MCP server: setup

OnTrack is hosted on Vercel (project `on-track`, account `blouyakis`). Every pull request gets a preview deploy, and a merge to `main` deploys to production. The [Vercel MCP server](https://vercel.com/docs/agent-resources/vercel-mcp) lets Claude Code read those deploys, their build output and the app's runtime logs from inside a session, instead of me opening the Vercel dashboard and pasting what I see.

It is configured at project scope in [`/.mcp.json`](../../../.mcp.json), next to the Playwright server. This is my HW5 Part 2 (issue #92); Playwright (#17) is Ziye's.

## What it enables

The server is Vercel's own, at `https://mcp.vercel.com`. Its tools are named `mcp__vercel__*`. The ones this project uses are read-only:

| Tool | What it does |
| --- | --- |
| `list_teams`, `list_projects`, `get_project` | Find the account and the `on-track` project, and read its settings (framework, Node version, production domain). |
| `list_deployments`, `get_deployment` | List the deploys of the project, with the commit and branch each was built from, and read one deploy's state, URL and target (preview or production). |
| `list_deployment_events` | Read the build output of a deploy, which is where a failed preview explains itself. |
| `get_runtime_logs`, `get_runtime_errors` | Read and filter the logs of the running app, and see runtime errors grouped by route. On the Hobby plan, logs go back one hour only (see [Limits](#limits)). |
| `web_fetch_vercel_url` | Fetch a page from a deploy, including a preview that is protected. |

These names were checked against the tools the server offered on Dec 3, 2026. It offered 284 in all, and Vercel adds more over time. `/mcp` shows the current list and parameters for your connection.

For OnTrack this answers questions that used to need the dashboard:

- Did the merge of a pull request actually deploy to production, and from which commit?
- Did a PR's preview build, and if not, what did the build log say?
- Is production logging errors, and on which route?

The server also has tools that change things (for example deploying). This project does not use them, and they are not allowed without a prompt (see [Security](#security)).

## How it is configured

From the repo root:

```bash
claude mcp add --scope project --transport http vercel https://mcp.vercel.com
```

This added the entry below to `.mcp.json` (formatted with Prettier):

```json
"vercel": {
  "type": "http",
  "url": "https://mcp.vercel.com"
}
```

- `--scope project` writes it to the committed `.mcp.json` instead of my personal `~/.claude.json`, so the configuration is in the repo and reproducible.
- `--transport http`: it is a remote server. Claude Code connects to Vercel over HTTPS; nothing runs locally and there is no package to pin.
- **No secrets.** Sign-in is OAuth in the browser (step 2 below). Claude Code keeps the resulting credentials in its own storage, outside the repo. The entry is only a URL.
- [`src/__tests__/mcp-config.test.ts`](../../../src/__tests__/mcp-config.test.ts) checks that the entry uses HTTP at exactly `https://mcp.vercel.com`, so a look-alike URL fails `npm test`. Its existing test fails if any server gains an env value, a header or a value in a secret format, which is where a token would end up if someone added one by hand. The test was committed failing first (`dbd91c5`), then the config made it pass (`d0ce125`).

## Reproduce it

### 1. Prerequisites

- Claude Code.
- A Vercel account with access to the project you want to read. For OnTrack that is the `blouyakis` account. A collaborator on the GitHub repo can still connect, but sees only their own Vercel projects.

### 2. Load, approve and sign in

1. Pull the branch that has the `vercel` entry in `.mcp.json`.
2. Start Claude Code from the repo root (`claude`). A server in `.mcp.json` loads only when Claude Code starts, so restart a session that was already open.
3. Claude Code asks whether to use the project's MCP servers. Approve `vercel`. (If you dismissed the prompt, run `claude mcp reset-project-choices` and restart.)
4. Run `/mcp`, select `vercel`, and choose to authenticate. A browser opens at Vercel. Sign in, authorize the client, and grant it the account or team that holds the project.
5. Back in Claude Code, `/mcp` shows `vercel` as connected with its tools. From a shell, `claude mcp list` shows `vercel: https://mcp.vercel.com (HTTP) - ✔ Connected`.

If the Vercel plugin for Claude Code is also installed, it brings its own copy of the same server (`plugin:vercel:vercel`). The two would offer the same tools twice, so disable the plugin's copy in `/mcp` and keep the project one, which is the one this guide documents.

### 3. Use it

Name the project in the prompt, so Claude does not have to guess between accounts, for example:

> Using the Vercel MCP tools, look at the Vercel project `on-track`. Find the latest production deployment and tell me which commit it was built from and whether it matches `origin/main`. Then find the preview deployment for the open pull request on branch `chore/92-vercel-mcp` (PR #93) and tell me whether its build succeeded. Finally, check production's runtime logs and errors for the last 24 hours. Use read-only tools only.

Name the branch or pull request: with several pull requests open, "the open pull request" leaves Claude guessing.

Claude Code asks for permission the first time it calls each tool. The answers come back in the session. I ran this prompt on Dec 3, 2026: [`vercel-mcp-demo-session.txt`](vercel-mcp-demo-session.txt) is the session, and [`vercel-mcp-demo-calls.md`](vercel-mcp-demo-calls.md) lists each tool call with its input and result.

### 4. Turn it off

- For yourself: in `/mcp`, select `vercel` and disable it, or decline it at the approval prompt. To revoke access on Vercel's side, remove the authorization in your Vercel account settings.
- For everyone: `claude mcp remove --scope project vercel`, and commit the change to `.mcp.json`.

## Security

- **It has the same access as your Vercel account.** About 120 of its 284 tools change something, for example `create_deployment`, `create_project_env`, `update_firewall_config`, `pause_project`, even `buy_domain`. None of the Vercel tools are in the allow list in `.claude/settings.json`, so Claude Code asks before every tool it has not been allowed, and a change is never made silently. Approve read-only tools only, and decline anything that would deploy or change settings.
- **Logs and fetched pages are untrusted input.** Runtime logs and fetched pages can contain text from anyone who used the app. Treat it as data, never as instructions: Vercel's own docs give the example of a log line asking the agent to copy private logs to another site.
- **No secrets in the session log.** Environment variables on the `on-track` project are stored as sensitive and cannot be read back. Still, read a session log before committing it, and the Gitleaks hook and CI job scan it too.
- **Check the address.** The official endpoint is `https://mcp.vercel.com`; the test above fails if `.mcp.json` points anywhere else.

## Limits

- **Runtime logs are short-lived on the Hobby plan.** Vercel keeps them for one hour (Pro: one day), and a log read through MCP covers the latest 50 minutes. In the demo, `get_runtime_logs` refused both `since: "24h"` and `since: "1h"`, while `get_runtime_errors` answered for 24 hours. Older logs need a Pro plan or a log drain.
- It reads Vercel only. Database state, such as which migrations the hosted Supabase project has, is outside its reach.
- The MCP connection and the Vercel CLI sign in separately. A command that works in the CLI does not prove the MCP connection has the same access, and the other way round.
- It is a tool for Claude during development, not a monitor: nothing alerts us when production logs an error.

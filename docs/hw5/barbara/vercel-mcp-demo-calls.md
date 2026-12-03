# Vercel MCP demo: every tool call

Dec 3, 2026, 10:19 to 10:32 AM ET, in a Claude Code session started in the `on-track-mcp` worktree (branch `chore/92-vercel-mcp`).

The export [`vercel-mcp-demo-session.txt`](vercel-mcp-demo-session.txt) collapses tool calls ("Called vercel 6 times … ctrl+o to expand"), so it does not show which tools ran or what they returned. This file lists every tool call of that session with its input and its result. It was extracted with `jq` from the session's raw transcript (the `.jsonl` file Claude Code keeps), without changes. The transcript itself is not committed: it also holds the system prompt and internal metadata.

Eight calls (4 to 11) went to the Vercel MCP server, all of them read-only. Two were refused by Vercel because the Hobby plan keeps runtime logs for only one hour. The other calls are `claude mcp reset-project-choices` (call 1, before the restart, so that Claude Code asked again about the project's servers), a `ToolSearch` that loaded the Vercel tool schemas, and two shell commands (`git fetch` and `gh pr view`) used to compare the deployments against GitHub.

## 1. `Bash`

Input:

```json
{"command":"claude mcp reset-project-choices","description":"Reset approval choices for project-scoped MCP servers"}
```

Result:

```
Project-scoped (.mcp.json) server approvals and rejections stored for this project have been reset.
You will be prompted for approval next time you start Claude Code.
```

## 2. `ToolSearch`

Input:

```json
{"query":"select:mcp__vercel__list_teams,mcp__vercel__list_projects,mcp__vercel__list_deployments,mcp__vercel__get_deployment,mcp__vercel__get_runtime_errors,mcp__vercel__get_runtime_logs,mcp__vercel__list_deployment_events"}
```

Result:

```
[tool_reference: mcp__vercel__list_teams]
[tool_reference: mcp__vercel__list_projects]
[tool_reference: mcp__vercel__list_deployments]
[tool_reference: mcp__vercel__get_deployment]
[tool_reference: mcp__vercel__get_runtime_errors]
[tool_reference: mcp__vercel__get_runtime_logs]
[tool_reference: mcp__vercel__list_deployment_events]
```

## 3. `Bash`

Input:

```json
{"command":"git fetch origin main --quiet && git rev-parse origin/main && git log -1 --format='%h %s' origin/main && cat .vercel/project.json 2>/dev/null | grep -v -i token","description":"Fetch origin/main and show its latest commit"}
```

Result:

```
f5e0b0acdcbd5c1f5ee5a3109b2c97cf0cb261b1
f5e0b0a Merge pull request #91 from blouyakis/chore/36-owasp-edition
```

## 4. `mcp__vercel__list_teams`

Input:

```json
{}
```

Result:

```
{
  "result": {
    "teams": [
      {
        "name": "blouyakis' projects",
        "slug": "blouyakis",
        "id": "team_gUfYy48T6AgCfusvslwQP9C8",
        "saml": {}
      }
    ],
    "pagination": {
      "count": 1,
      "next": 1793311610235,
      "prev": 1793311610235
    }
  }
}
```

## 5. `mcp__vercel__list_projects`

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","search":"on-track"}
```

Result:

```
{
  "result": {
    "projects": [
      {
        "id": "prj_ExIYlvQfVEwD315ROozcPIXEAgFd",
        "name": "on-track",
        "accountId": "team_gUfYy48T6AgCfusvslwQP9C8",
        "createdAt": 1796053067592,
        "updatedAt": 1796248015558
      }
    ],
    "pagination": {
      "count": 1,
      "prev": 1796248015558
    }
  }
}
```

## 6. `mcp__vercel__list_deployments`

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","target":"production","limit":3}
```

Result:

```
{
  "result": {
    "deployments": {
      "pagination": {
        "count": 3,
        "next": 1796228685028,
        "prev": 1796247995629
      },
      "deployments": [
        {
          "id": "dpl_D7dMaqhXpTxVNCRoMeFfUb1Hxgki",
          "name": "on-track",
          "url": "on-track-193cu7qvc-blouyakis.vercel.app",
          "created": 1796247995629,
          "state": "READY",
          "target": "production",
          "creator": {
            "uid": "cOCTsKS6TMMchdMxIBvOrn5z",
            "username": "blouyakis"
          },
          "meta": {
            "githubCommitRef": "main",
            "githubCommitSha": "f5e0b0acdcbd5c1f5ee5a3109b2c97cf0cb261b1",
            "githubCommitMessage": "Merge pull request #91 from blouyakis/chore/36-owasp-edition\n\ndocs: say which OWASP top 10 edition CLAUDE.md follows",
            "githubRepo": "on-track",
            "githubOrg": "blouyakis"
          },
          "inspectorUrl": "https://vercel.com/blouyakis/on-track/D7dMaqhXpTxVNCRoMeFfUb1Hxgki",
          "isRollbackCandidate": true
        },
        {
          "id": "dpl_EcZqsyMGbh81JJ8F9srao3wVxhSD",
          "name": "on-track",
          "url": "on-track-4na0puw2v-blouyakis.vercel.app",
          "created": 1796229679620,
          "state": "READY",
          "target": "production",
          "creator": {
            "uid": "cOCTsKS6TMMchdMxIBvOrn5z",
            "username": "blouyakis"
          },
          "meta": {
            "githubCommitRef": "main",
            "githubCommitSha": "92c18fa8c3dfc60ea850a91f8839584486db57e3",
            "githubCommitMessage": "Merge pull request #87 from blouyakis/docs/19-log-entries-34\n\ndocs: add log entries 34 to 37 and Ziye's Nov 30 standup",
            "githubRepo": "on-track",
            "githubOrg": "blouyakis"
          },
          "inspectorUrl": "https://vercel.com/blouyakis/on-track/EcZqsyMGbh81JJ8F9srao3wVxhSD",
          "isRollbackCandidate": true
        },
        {
          "id": "dpl_9tesTPyELrLTjwCX5jTE1XwqtCUQ",
          "name": "on-track",
          "url": "on-track-eccyh3ws6-blouyakis.vercel.app",
          "created": 1796228685028,
          "state": "READY",
          "target": "production",
          "creator": {
            "uid": "cOCTsKS6TMMchdMxIBvOrn5z",
            "username": "blouyakis"
          },
          "meta": {
            "githubCommitRef": "main",
            "githubCommitSha": "cc75f9b3369ef80c4fc929785de9eb7684912d92",
            "githubCommitMessage": "Merge pull request #84 from blouyakis/chore/36-security-gates\n\nchore: add the security gates: Gitleaks, Definition of Done criteria and OWASP notes",
            "githubRepo": "on-track",
            "githubOrg": "blouyakis"
          },
          "inspectorUrl": "https://vercel.com/blouyakis/on-track/9tesTPyELrLTjwCX5jTE1XwqtCUQ",
          "isRollbackCandidate": false
        }
      ]
    }
  }
}
```

## 7. `mcp__vercel__list_deployments`

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","branch":"chore/92-vercel-mcp","limit":5}
```

Result:

```
{
  "result": {
    "deployments": {
      "pagination": {
        "count": 1,
        "prev": 1796230879632
      },
      "deployments": [
        {
          "id": "dpl_3JTtuCRZj7RSyPEARucAKYbg8Hy6",
          "name": "on-track",
          "url": "on-track-3maa3xt3n-blouyakis.vercel.app",
          "created": 1796230879632,
          "state": "READY",
          "target": null,
          "creator": {
            "uid": "cOCTsKS6TMMchdMxIBvOrn5z",
            "username": "blouyakis"
          },
          "meta": {
            "githubCommitRef": "chore/92-vercel-mcp",
            "githubCommitSha": "b1c9ef749ddc73699203866b28ee2ab79f79794b",
            "githubCommitMessage": "docs: add the Vercel MCP setup guide and Barbara's HW5 folder\n\nHW5 is individual, so Barbara's evidence goes in docs/hw5/barbara/. The\nguide covers the claude mcp add command, the OAuth sign-in through /mcp,\nthe read-only tools this project uses, the security notes (account-wide\naccess, no allowe...",
            "githubRepo": "on-track",
            "githubOrg": "blouyakis"
          },
          "inspectorUrl": "https://vercel.com/blouyakis/on-track/3JTtuCRZj7RSyPEARucAKYbg8Hy6",
          "isRollbackCandidate": false
        }
      ]
    }
  }
}
```

## 8. `mcp__vercel__get_runtime_errors`

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","since":"24h"}
```

Result:

```
## Runtime Errors

**Project:** prj_ExIYlvQfVEwD315ROozcPIXEAgFd

No runtime errors found in the selected time range.
```

## 9. `mcp__vercel__get_runtime_logs` (refused)

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","environment":"production","since":"24h","group_by":"level"}
```

Result:

```
{"error":{"message":"Vercel API request failed (400: bad_request). The hobby plan does not retain runtime logs for the requested time range. The window exceeds your plan’s runtime-log retention. Try a recent window such as since: \"30m\"; Hobby retains 1 hour, Pro 1 day, and Enterprise 3 days without Observability Plus.","recovery":"Check the API message, arguments, target team and resource state. Correct the request before retrying.","remediation":{"actor":"agent","action":"correct_request"},"status":400,"code":"bad_request","operation":"get_runtime_logs","requestId":"iad1:iad1:sfo1:sfo1:iad1:iad1:sfo1:sfo1::sfo1::fn9ff-1796311943737-3aecc23de22e"},"cliFallback":{"commandTemplate":"vercel --scope {teamSlugOrId} logs --project {projectIdOrName}","guidance":"Check the API message, arguments, target team and resource state. Correct the request before retrying.","kind":"native","command":{"argv":["vercel","--scope","{teamSlugOrId}","logs","--project","{projectIdOrName}"],"help":["vercel","logs","--help"],"limitations":"Reads request-logs, defaulting to 24 hours and 100 logs (MCP log reads: latest 50 minutes, 50 logs, capped at 100 logs/3 pages). Match deployment, time and level filters. The CLI reads request records; MCP runtime logs read individual observability events without status codes. Does not reproduce MCP group_by counts or the separate request-errors clusters; log message shapes differ."},"targetInstructions":"Fill team/project placeholders from tool inputs or route context and apply explicit scope selectors. Reuse known IDs without identity/team probes; discover only missing scope or diagnose a CLI access/not-found error. Never use a different CLI default.","context":{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd"},"help":"vercel logs --help"}}
```

## 10. `mcp__vercel__get_runtime_logs` (refused)

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","environment":"production","since":"1h","group_by":"level"}
```

Result:

```
{"error":{"message":"Vercel API request failed (400: bad_request). The hobby plan does not retain runtime logs for the requested time range. The window exceeds your plan’s runtime-log retention. Try a recent window such as since: \"30m\"; Hobby retains 1 hour, Pro 1 day, and Enterprise 3 days without Observability Plus.","recovery":"Check the API message, arguments, target team and resource state. Correct the request before retrying.","remediation":{"actor":"agent","action":"correct_request"},"status":400,"code":"bad_request","operation":"get_runtime_logs","requestId":"iad1:iad1:sfo1:sfo1:iad1:iad1:sfo1:sfo1::sfo1::vjbpx-1796311947011-7a423e745f69"},"cliFallback":{"commandTemplate":"vercel --scope {teamSlugOrId} logs --project {projectIdOrName}","guidance":"Check the API message, arguments, target team and resource state. Correct the request before retrying.","kind":"native","command":{"argv":["vercel","--scope","{teamSlugOrId}","logs","--project","{projectIdOrName}"],"help":["vercel","logs","--help"],"limitations":"Reads request-logs, defaulting to 24 hours and 100 logs (MCP log reads: latest 50 minutes, 50 logs, capped at 100 logs/3 pages). Match deployment, time and level filters. The CLI reads request records; MCP runtime logs read individual observability events without status codes. Does not reproduce MCP group_by counts or the separate request-errors clusters; log message shapes differ."},"targetInstructions":"Fill team/project placeholders from tool inputs or route context and apply explicit scope selectors. Reuse known IDs without identity/team probes; discover only missing scope or diagnose a CLI access/not-found error. Never use a different CLI default.","context":{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd"},"help":"vercel logs --help"}}
```

## 11. `mcp__vercel__get_runtime_logs`

Input:

```json
{"teamId":"team_gUfYy48T6AgCfusvslwQP9C8","projectId":"prj_ExIYlvQfVEwD315ROozcPIXEAgFd","environment":"production","limit":100}
```

Result:

```
## Runtime Logs

**Project:** prj_ExIYlvQfVEwD315ROozcPIXEAgFd
**Time range:** 2026-12-03T14:42:29.485Z → 2026-12-03T15:32:29.485Z

No logs found for the specified criteria.
```

## 12. `Bash`

Input:

```json
{"command":"gh pr view 93 --json number,state,headRefName,headRefOid","description":"Show PR 93's branch and head commit"}
```

Result:

```
{"headRefName":"chore/92-vercel-mcp","headRefOid":"b1c9ef749ddc73699203866b28ee2ab79f79794b","number":93,"state":"OPEN"}
```


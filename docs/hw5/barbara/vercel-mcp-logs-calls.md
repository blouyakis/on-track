# Vercel MCP log read: every tool call

Dec 3, 2026, 11:08 AM ET, in a Claude Code session started in the main checkout (`on-track/on-track`, on `main` after PR #93 merged).

The first demo ([`vercel-mcp-demo-calls.md`](vercel-mcp-demo-calls.md)) could not show a log line: the Hobby plan keeps runtime logs for one hour, and nobody had used the app in the 50 minutes it could read. So at 16:06 UTC six page requests were sent to production (`/`, `/sign-in`, `/sign-up`, `/projects`), and this session read the logs two minutes later.

The export [`vercel-mcp-logs-session.txt`](vercel-mcp-logs-session.txt) collapses tool calls, so this file lists every tool call of the session with its input and result, extracted with `jq` from the raw transcript without changes. Three calls went to the Vercel MCP server, all read-only.

What it shows:

- The log read returned six lines from the last 30 minutes, the newest being the `GET /` at 16:06:50 UTC.
- Every line has the same message, `[tls-profile] applied …`, which comes from Vercel's Node.js runtime, not from the app. The app logs errors only (see `CLAUDE.md`, A09), so a successful request leaves no line of its own. Only one of the six requests sent at 16:06 appears; it looks as if the runtime prints this line once per new function instance, but that is my reading, not something Vercel documents in the result.
- Runtime logs carry no HTTP status codes; those are in the request logs in the Vercel dashboard.
- The same window filtered to `error`, `fatal` and `warning` returned nothing.

## 1. `ToolSearch`

Input:

```json
{"query":"select:mcp__vercel__list_projects,mcp__vercel__get_runtime_logs,mcp__vercel__list_teams"}
```

Result:

```
[tool_reference: mcp__vercel__list_projects]
[tool_reference: mcp__vercel__get_runtime_logs]
[tool_reference: mcp__vercel__list_teams]
```

## 2. `Bash`

Input:

```json
{"command":"cat .vercel/project.json 2>/dev/null || echo none","description":"Read linked Vercel project IDs"}
```

Result:

```
none
```

## 3. `mcp__vercel__list_teams`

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

## 4. `mcp__vercel__get_runtime_logs`

Input:

```json
{"projectId":"on-track","teamId":"team_gUfYy48T6AgCfusvslwQP9C8","environment":"production","since":"30m","limit":100}
```

Result:

```
## Runtime Logs

**Project:** prj_ExIYlvQfVEwD315ROozcPIXEAgFd
**Time range:** 2026-12-03T15:38:14.492Z → 2026-12-03T16:08:14.492Z

### 2026-12-03T16:06:50.188Z GET / [info/function]
dep=dpl_DphzidaJ9P5GD9nYQARZTr3rNW1g branch=main request=wdz9r-1796314009283-2a932176827a domain=on-track-gamma-two.vercel.app environment=production region=iad1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

### 2026-12-03T15:52:32.630Z GET /sign-up [info/function]
dep=dpl_DphzidaJ9P5GD9nYQARZTr3rNW1g branch=main request=cs6ld-1796313152549-00b424cad19e domain=on-track-rlcfnfdfp-blouyakis.vercel.app environment=production region=sfo1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

### 2026-12-03T15:51:36.177Z GET /sign-up [info/function]
dep=dpl_9Uq43cDd6RacEAHWtsbe9jymKZ8r branch=main request=xcxmv-1796313096105-ef56b1fc4344 domain=on-track-qwomvtszz-blouyakis.vercel.app environment=production region=sfo1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

### 2026-12-03T15:51:05.613Z GET /sign-up [info/function]
dep=dpl_GQQKaUqBknXDAQB8JNnapjH4cdPU branch=main request=fhsq2-1796313065534-94738cf24ec7 domain=on-track-6zlyd38ae-blouyakis.vercel.app environment=production region=sfo1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

### 2026-12-03T15:41:17.475Z GET /sign-up [info/function]
dep=dpl_iD4moVYS5C9nJ22PZxQWHBetdS7P branch=main request=9gp49-1796312477395-4d63453e9733 domain=on-track-kiwzjghqp-blouyakis.vercel.app environment=production region=sfo1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

### 2026-12-03T15:40:59.936Z GET /sign-up [info/function]
dep=dpl_7h8LQSJ818uqYhsaNpKbMxkCh1r9 branch=main request=rzn8q-1796312459582-5841e6f498af domain=on-track-rlecwy9x1-blouyakis.vercel.app environment=production region=sfo1 runtime=nodejs26.x stream=stdout
    [tls-profile] applied 'commercial/2025' -> /var/runtime/tls-profiles/commercial-2025.conf

```

## 5. `mcp__vercel__get_runtime_logs`

Input:

```json
{"projectId":"on-track","teamId":"team_gUfYy48T6AgCfusvslwQP9C8","environment":"production","since":"30m","level":["error","fatal","warning"]}
```

Result:

```
## Runtime Logs

**Project:** prj_ExIYlvQfVEwD315ROozcPIXEAgFd
**Time range:** 2026-12-03T15:38:19.021Z → 2026-12-03T16:08:19.021Z

No logs found for the specified criteria.
```


# OnTrack: Product Requirements

CS6983 AI Coding, Fall 2026, Project 3
Team: Barbara (Bobbi) Louyakis, Ziye Huang

## Problem

Any group that works together eventually has to answer the same questions: who did what, when, and how much time did it take? Today the answers live in hand-built spreadsheets, chat threads, and memory. Someone has to copy updates into the log, the format changes from team to team, and the person overseeing the work only sees it when a file is sent to them. It is hard to tell whether the workload is balanced, what was decided in a meeting, or what each person contributed until the end, when it is too late to fix.

Time trackers record hours but not decisions or communication. Project boards track tasks but not each person's effort. OnTrack is one shared, trustworthy record of both.

## Target users

Any group that needs a shared record of its work: class project teams, workplace teams, clubs, and volunteer groups.

## Roles

Roles are assigned per project. One person can be a Contributor on one project and an Overseer on another.

| Role | Who it is | What they can do |
| --- | --- | --- |
| Contributor | A member of the project team | Log entries, edit their own entries, view all entries in their project, download reports for their project, see every member's planned hours, get a project digest |
| Overseer | The instructor, manager, or coordinator | Create a project, share its invite code, replace the invite code, remove a Contributor, set planned hours, view all entries and the summary, download reports, get a project digest |

Nobody can see a project they do not belong to.

## User stories

1. As a contributor who keeps a tracker spreadsheet by hand, I want to log each contribution with its date, hours, type, and details in one form, so that my work is recorded as I go without maintaining a separate file.
2. As a contributor on a team, I want to see my teammates' entries for our project, so that I know what has been done without asking in chat.
3. As a contributor who records team meetings, I want to log the attendees, decisions, and action items for a meeting, so that our communication and our work live in the same record.
4. As an overseer of several teams, I want a summary of each contributor's planned and logged hours, so that I can spot an unbalanced workload before the project ends.
5. As a contributor on more than one project, I want each project's log visible only to its own members and overseer, so that our entries stay private to the people involved.
6. As an overseer or contributor who has to submit a record, I want to download a summary or detailed report as a PDF, so that I can hand it in or file it without reformatting a spreadsheet.
7. As a member of a busy project, I want a short written digest of the last week's entries, so that I can catch up on who did what without reading every entry.

## Features

### Projects
- An Overseer creates a project and gets an invite code.
- A Contributor joins a project with the invite code.
- A user sees only the projects they belong to.
- The Overseer can replace a project's invite code. The old code stops working at once.
- The Overseer can remove a Contributor from a project, after a confirmation. A removed Contributor's entries stay in the log, marked as from a removed member, and still count in the summary and the reports. They can rejoin only with the current invite code.
- To keep a removed Contributor out, the Overseer also replaces the invite code.

### Entries
- Fields: date, hours, type, details, optional link.
- Hours are the time the entry's own activity took: a meeting's length, the time a review took, the work in a Work entry. Coding time goes in its own Work entries.
- Hours back-filled from an AI estimate should say "Hours estimated" in the entry's details. This is a convention for contributors; the app does not check it.
- Types: Work, Admin, Meeting, Check-in, Standup, Async update, Planning, Sprint planning, Review, Retrospective, Other. Each of the eleven is its own separate type; none are combined or treated as aliases of another.
- Meeting, Check-in, Standup, Planning, Sprint planning, Review, and Retrospective entries add: attendees, decisions made, action items.
- A Contributor can edit or delete only their own entries.

### Project log
- Lists all entries in a project, newest first.
- Filter by contributor, type, and date range.

### Overseer dashboard
- Per contributor: planned hours, logged hours, the difference, and entry counts by type.
- Each contributor's share of total logged hours.

### PDF reports
- Summary report: totals per contributor for a date range.
- Detailed report: every entry in a date range.
- One download button with the two options.

### Project digest
- Any member of a project, Contributor or Overseer, can ask for a digest: a short written summary of the project's recent entries, written by an AI agent.
- Recent entries are those dated in the last 7 days, today included.
- The digest says who worked on what in the recent entries. It also compares each contributor's all-time logged hours with their planned hours, the same numbers as the Overseer dashboard. The 7-day window decides only which entries the digest describes, not the hours it compares. This is the same for a Contributor and the Overseer.
- Entries from removed members are included, marked as from a removed member.
- Each member can get at most 2 digests per project per day. Each member sees how many they have left today; nobody sees another member's count.
- The digest is shown on the page and is not saved.
- If the digest fails or takes too long, the page shows a readable message and the rest of the page still works.
- To write the digest, the text of the recent entries is sent to an external AI provider.

## Rules the logic must enforce

These are the candidates for test-driven development.

### Visibility
- A user can read a project's entries only if they are a Contributor or the Overseer of that project.
- A Contributor can edit or delete only entries they created.
- An Overseer can read every entry in their project but cannot edit a Contributor's entries.
- A user with no membership in a project gets no data from it, including its name.
- Only the Overseer of a project can replace its invite code or remove a member.
- The Overseer can remove a Contributor, but not themselves.
- A removed Contributor is treated as having no membership: they get no data from the project, including its name, and cannot add, edit or delete entries.
- Replacing the invite code makes the old code join nothing, with the same answer as a code that never existed.
- Every member of a project, Contributor or Overseer, can read the planned hours of every member of that project. Only the Overseer can set them.

### Contribution summary
- Logged hours per contributor equal the sum of that contributor's entry hours in the date range.
- Shares of total hours add up to 100%, or all show 0% when no hours are logged.
- Planned minus logged is reported per contributor.

### Entry validation
- Date is required and cannot be in the future.
- Hours are required, greater than 0, and no more than 24 for one entry.
- Type is required and must be one of the listed types.
- Details are required.
- A link, when present, must be a valid URL.

### Project digest
- Only a Contributor or the Overseer of a project can get its digest. A user with no membership, including a removed Contributor, gets no digest and no data from the project.
- The digest is built only from this project's entries and planned hours that the member can already read. The agent gets no other data.
- The digest compares each contributor's logged hours across all dates with their planned hours, the same numbers as the Overseer dashboard. The 7-day window decides only which entries the digest describes.
- Recent entries are those dated today or in the 6 days before, by entry date. Today is the same as for entries: the date at UTC+14.
- A member can get at most 2 digests per project per day, counted on the server. A day starts at 00:00 UTC+14, the same "today" as for entries. Digests in one project do not count against another.
- The limit holds even when requests arrive at the same time: with 1 digest left, two simultaneous requests give one digest and one refusal.
- A digest counts once the request is sent to the AI model, including when the model returns an error or the request times out. A request that fails before it is sent does not count: a missing API key, a user who is not signed in or not a member, a member at the limit, or no recent entries.
- With no recent entries, the AI model is not called, the member is told there are no recent entries, and the request does not count. This is checked before the limit, so a member at the limit with no recent entries is told there are no recent entries.
- At the limit, the request is refused and the AI model is not called. The message does not name a day, for example: "You've used today's 2 digests. Try again after the daily reset."
- If the AI model returns an error or does not answer in time, the member sees a readable message, and the rest of the page still works.
- The agent runs only on the server, and its API key never reaches the browser.
- The agent uses no tools and does not open links in entries.
- Entry text is passed to the agent as data, never as instructions.
- Prompts and digests are not written to logs.

## Out of scope

- Task lists, dependencies, phases, and milestones.
- Timers and automatic time tracking.
- Email or push notifications.
- Automatic import from GitHub or other tools.
- File uploads.

## Definition of done

- Acceptance criteria in the GitHub issue are met.
- Tests were written before the implementation and pass.
- Lint and type check pass.
- Security:
  - Server code takes the user from the session and the role from the membership, and checks both before it reads or writes. Nothing about identity or role is trusted from the client.
  - A new table, policy or database function has Row Level Security or its own membership check, and a database test that shows a non-member being refused.
  - Every input is validated on the server.
  - No secrets in the code, the tests, the docs or the session logs. The Gitleaks hook and CI job pass.
  - `npm audit` passes at the high level.
  - The security reviewer sub-agent has been run when the change touches server code, a migration, a workflow or the MCP config, and its blocking findings are fixed.
- The pull request was reviewed by the other partner.
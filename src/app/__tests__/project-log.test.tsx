import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { signOut } from "@/app/auth-actions";
import { ProjectLog } from "@/app/project-log";
import { createClient } from "@/utils/supabase/server";

// The database layer is mocked at the boundary: the component only ever sees
// this fake Supabase client.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));
// The real redirect() throws to stop rendering, so the fake does too.
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("@/app/actions", () => ({
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  deleteEntry: vi.fn(),
}));
vi.mock("@/app/auth-actions", () => ({ signOut: vi.fn() }));
vi.mock("@/app/member-actions", () => ({
  removeMember: vi.fn(),
  replaceInviteCode: vi.fn(),
}));

const USER = { id: "user-id", email: "bobbi@example.com" };
const MEMBERSHIP = { project_id: "project-id", role: "contributor" };
const ENTRY = {
  id: "entry-id",
  author_id: USER.id,
  entry_date: "2026-11-14",
  hours: 1.5,
  type: "work",
  details: "Wrote the migration.",
  link: null,
  attendees: null,
  decisions: null,
  action_items: null,
  created_at: "2026-11-14T12:00:00Z",
};

const INVITE_CODE = "K7QXM-2RDTP";

type MemberRow = {
  user_id: string;
  email: string;
  role: string;
  removed?: boolean;
};

type FakeOptions = {
  user?: { id: string; email?: string } | null;
  membership?: {
    project_id: string;
    role: string;
    removed_at?: string | null;
  } | null;
  membershipError?: { message: string } | null;
  entries?: (typeof ENTRY)[];
  members?: MemberRow[];
  membersError?: { message: string } | null;
};

type SearchParams = Record<string, string | string[] | undefined>;

// The page passes the URL's params and search params down without awaiting
// them.
function onProject(
  projectId = MEMBERSHIP.project_id,
  searchParams: SearchParams = {},
) {
  return {
    params: Promise.resolve({ projectId }),
    searchParams: Promise.resolve(searchParams),
  };
}

// Every query method returns the same chain, and the last call in each of
// the component's queries, overrideTypes, resolves with the rows.
function query(result: unknown) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "limit", "order", "maybeSingle"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.overrideTypes = vi.fn(() => Promise.resolve(result));
  return chain;
}

function fakeSupabase({
  user = USER,
  membership = MEMBERSHIP,
  membershipError = null,
  entries = [ENTRY],
  members = [],
  membersError = null,
}: FakeOptions) {
  const memberships = query({
    data: membershipError ? null : membership,
    error: membershipError,
  });
  const from = vi.fn((table: string) => {
    if (table === "memberships") return memberships;
    if (table === "projects") return query({ data: { name: "Capstone" } });
    return query({ data: entries, error: null });
  });
  // The database functions the page calls: the project's members, and the
  // invite code.
  const rpc = vi.fn((name: string) =>
    Promise.resolve(
      name === "project_members"
        ? { data: membersError ? null : members, error: membersError }
        : { data: INVITE_CODE, error: null },
    ),
  );
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    },
    from,
    rpc,
  };
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return { from, rpc, memberships };
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("ProjectLog, signed out", () => {
  test("sends the visitor to the sign-in page", async () => {
    fakeSupabase({ user: null });

    await expect(ProjectLog(onProject())).rejects.toThrow("NEXT_REDIRECT");

    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });

  test("reads nothing from any table", async () => {
    const { from } = fakeSupabase({ user: null });

    await expect(ProjectLog(onProject())).rejects.toThrow("NEXT_REDIRECT");

    expect(from).not.toHaveBeenCalled();
  });
});

describe("ProjectLog, signed in", () => {
  test("shows the project, its entries and who is signed in", async () => {
    fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Capstone" })).toBeTruthy();
    expect(screen.getByText("Wrote the migration.")).toBeTruthy();
    expect(screen.getByText("bobbi@example.com")).toBeTruthy();
  });

  test("has a Sign out button that runs the signOut action", async () => {
    fakeSupabase({});
    render(await ProjectLog(onProject()));

    const button = screen.getByRole("button", { name: "Sign out" });
    const form = button.closest("form");
    if (!form) throw new Error("The button is not inside a form.");
    fireEvent.submit(form);

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });

  // "lets a user with no project sign out" moved to project-list.test.tsx:
  // a user with no project now lands on the list of projects, not here.

  test("offers no demo sign-in", async () => {
    fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(screen.queryByText(/demo/i)).toBeNull();
  });
});

// The page is for one project, named in the URL. The URL is only a request:
// the membership looked up on the server decides what is shown.
describe("ProjectLog, on one project's page", () => {
  test("looks up the signed-in user's membership in the project from the URL", async () => {
    const { memberships } = fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(memberships.eq).toHaveBeenCalledWith("user_id", USER.id);
    expect(memberships.eq).toHaveBeenCalledWith(
      "project_id",
      MEMBERSHIP.project_id,
    );
  });

  test("links back to the list of the user's projects", async () => {
    fakeSupabase({});

    render(await ProjectLog(onProject()));

    const link = screen.getByRole("link", { name: "Your projects" });
    expect(link.getAttribute("href")).toBe("/");
  });

  test("shows a contributor the entry form", async () => {
    fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(screen.getByRole("heading", { name: "Add an entry" })).toBeTruthy();
  });

  test("shows the overseer no entry form", async () => {
    fakeSupabase({
      membership: { project_id: MEMBERSHIP.project_id, role: "overseer" },
    });

    render(await ProjectLog(onProject()));

    expect(screen.queryByRole("heading", { name: "Add an entry" })).toBeNull();
    expect(screen.getByText("Wrote the migration.")).toBeTruthy();
  });
});

describe("ProjectLog, the invite code", () => {
  test("shows the overseer the project's invite code to share", async () => {
    const { rpc } = fakeSupabase({
      membership: { project_id: MEMBERSHIP.project_id, role: "overseer" },
    });

    render(await ProjectLog(onProject()));

    expect(screen.getByRole("heading", { name: "Invite code" })).toBeTruthy();
    expect(screen.getByText(INVITE_CODE)).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith("project_invite_code", {
      p_project_id: MEMBERSHIP.project_id,
    });
  });

  test("shows a contributor no invite code, and does not ask for one", async () => {
    const { rpc } = fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(screen.queryByRole("heading", { name: "Invite code" })).toBeNull();
    expect(screen.queryByText(INVITE_CODE)).toBeNull();
    // Narrowed from "no database function at all": the page may call other
    // functions for a contributor, but never the one for the invite code.
    expect(rpc).not.toHaveBeenCalledWith(
      "project_invite_code",
      expect.anything(),
    );
  });

  // A role the app does not know is treated as no role at all.
  test("shows no invite code or entry form for a role that is not listed", async () => {
    const { rpc } = fakeSupabase({
      membership: { project_id: MEMBERSHIP.project_id, role: "admin" },
    });

    render(await ProjectLog(onProject()));

    expect(screen.queryByText(INVITE_CODE)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Add an entry" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Capstone" })).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});

// A user with no membership in a project gets no data from it, including its
// name. A project that does not exist looks exactly the same.
describe("ProjectLog, a project the user is not a member of", () => {
  const NOT_FOUND =
    "This project does not exist, or you are not a member of it.";

  test("says the project was not found and shows nothing from it", async () => {
    fakeSupabase({ membership: null });

    render(await ProjectLog(onProject("someone-elses-project")));

    expect(screen.getByText(NOT_FOUND)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Capstone" })).toBeNull();
    expect(screen.queryByText("Wrote the migration.")).toBeNull();
    expect(screen.queryByText(INVITE_CODE)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Add an entry" })).toBeNull();
  });

  test("reads nothing but the membership", async () => {
    const { from, rpc } = fakeSupabase({ membership: null });

    render(await ProjectLog(onProject("someone-elses-project")));

    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("memberships");
    expect(rpc).not.toHaveBeenCalled();
  });

  // For example an id in the URL that is not a UUID.
  test("gives the same answer when the membership lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { from } = fakeSupabase({
      membershipError: { message: "invalid input syntax for type uuid" },
    });

    render(await ProjectLog(onProject("not-a-uuid")));

    expect(screen.getByText(NOT_FOUND)).toBeTruthy();
    expect(screen.queryByText(/uuid/)).toBeNull();
    expect(from).toHaveBeenCalledTimes(1);
  });

  test("still lets the user go back to their projects or sign out", async () => {
    fakeSupabase({ membership: null });

    render(await ProjectLog(onProject("someone-elses-project")));

    expect(screen.getByRole("link", { name: "Your projects" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });
});

// Cara and the signed-in user are contributors; Olivia oversees the project.
const ME = { user_id: USER.id, email: USER.email, role: "contributor" };
const CARA = {
  user_id: "cara-id",
  email: "cara@example.com",
  role: "contributor",
};
const OLIVIA = {
  user_id: "olivia-id",
  email: "olivia@example.com",
  role: "overseer",
};
// Ordered by email, as the database function returns them.
const MEMBERS = [ME, CARA, OLIVIA];

// Four entries, deliberately not in the order the log shows them.
const LOG = [
  {
    ...ENTRY,
    id: "e-oldest",
    author_id: ME.user_id,
    entry_date: "2026-11-01",
    created_at: "2026-11-01T12:00:00Z",
    details: "Oldest work.",
  },
  {
    ...ENTRY,
    id: "e-newest",
    author_id: CARA.user_id,
    entry_date: "2026-11-20",
    created_at: "2026-11-20T12:00:00Z",
    details: "Newest work.",
  },
  {
    ...ENTRY,
    id: "e-meeting",
    author_id: CARA.user_id,
    entry_date: "2026-11-10",
    created_at: "2026-11-10T12:00:00Z",
    type: "meeting",
    details: "Kickoff meeting.",
  },
  {
    ...ENTRY,
    id: "e-middle",
    author_id: ME.user_id,
    entry_date: "2026-11-15",
    created_at: "2026-11-15T12:00:00Z",
    details: "Middle work.",
  },
];
const NEWEST_FIRST = [
  "Newest work.",
  "Middle work.",
  "Kickoff meeting.",
  "Oldest work.",
];

function projectLog() {
  return within(screen.getByRole("region", { name: "Project log" }));
}

// The details of the entries in the log, in the order they are shown.
function shownEntries() {
  return projectLog()
    .queryAllByRole("listitem")
    .map((item) =>
      NEWEST_FIRST.find((details) => item.textContent?.includes(details)),
    );
}

// The list item that holds the entry with these details.
function entryItem(details: string) {
  const item = projectLog().getByText(details).closest("li");
  if (!item) throw new Error("The entry is not inside a list item.");
  return within(item);
}

function filterForm() {
  return within(projectLog().getByRole("form", { name: "Filter the log" }));
}

async function renderLog(searchParams: SearchParams = {}) {
  fakeSupabase({ entries: LOG, members: MEMBERS });
  render(await ProjectLog(onProject(MEMBERSHIP.project_id, searchParams)));
}

describe("ProjectLog, who logged each entry", () => {
  test("asks who is on the project and shows who logged each entry", async () => {
    const { rpc } = fakeSupabase({ entries: LOG, members: MEMBERS });

    render(await ProjectLog(onProject()));

    expect(rpc).toHaveBeenCalledWith("project_members", {
      p_project_id: MEMBERSHIP.project_id,
    });
    expect(entryItem("Newest work.").getByText(CARA.email)).toBeTruthy();
    expect(
      entryItem("Oldest work.").getByText(`${USER.email} (you)`),
    ).toBeTruthy();
  });

  test("shows the overseer who logged each entry", async () => {
    fakeSupabase({
      user: { id: OLIVIA.user_id, email: OLIVIA.email },
      membership: { project_id: MEMBERSHIP.project_id, role: "overseer" },
      entries: LOG,
      members: MEMBERS,
    });

    render(await ProjectLog(onProject()));

    expect(entryItem("Newest work.").getByText(CARA.email)).toBeTruthy();
    expect(entryItem("Oldest work.").getByText(ME.email)).toBeTruthy();
  });

  test("still shows the log when the members cannot be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeSupabase({
      entries: LOG,
      membersError: { message: "permission denied for function" },
    });

    render(await ProjectLog(onProject()));

    expect(shownEntries()).toEqual(NEWEST_FIRST);
    expect(entryItem("Newest work.").getByText("Teammate")).toBeTruthy();
    expect(screen.queryByText(/permission denied/)).toBeNull();
  });
});

// Which entries get Edit and Delete is decided on the server, from the
// membership and the visibility rules; the actions check it again.
describe("ProjectLog, edit and delete controls", () => {
  test("shows a contributor Edit and Delete on their own entry only", async () => {
    fakeSupabase({ entries: LOG, members: MEMBERS });

    render(await ProjectLog(onProject()));

    const own = entryItem("Oldest work.");
    expect(own.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(own.getByRole("button", { name: "Delete" })).toBeTruthy();

    const teammates = entryItem("Newest work.");
    expect(teammates.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(teammates.queryByRole("button", { name: "Delete" })).toBeNull();
  });

  test("shows the overseer no Edit or Delete on any entry", async () => {
    fakeSupabase({
      user: { id: OLIVIA.user_id, email: OLIVIA.email },
      membership: { project_id: MEMBERSHIP.project_id, role: "overseer" },
      entries: LOG,
      members: MEMBERS,
    });

    render(await ProjectLog(onProject()));

    const log = projectLog();
    expect(log.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(log.queryByRole("button", { name: "Delete" })).toBeNull();
  });
});

describe("ProjectLog, filters", () => {
  test("has a filter form that sends its values to this project's page", async () => {
    await renderLog();

    const form = projectLog().getByRole("form", { name: "Filter the log" });
    expect(form.getAttribute("action")).toBe("/projects/project-id");
  });

  // The overseer cannot log entries, so is not a contributor to filter by.
  test("offers the project's contributors as a filter, not its overseer", async () => {
    await renderLog();

    const select = filterForm().getByLabelText(
      "Contributor",
    ) as HTMLSelectElement;
    expect(Array.from(select.options).map((option) => option.text)).toEqual([
      "All contributors",
      ME.email,
      CARA.email,
    ]);
  });

  test("shows every entry, newest first, when no filter is set", async () => {
    await renderLog();

    expect(shownEntries()).toEqual(NEWEST_FIRST);
  });

  test("filters by type", async () => {
    await renderLog({ type: "meeting" });

    expect(shownEntries()).toEqual(["Kickoff meeting."]);
  });

  test("filters by contributor", async () => {
    await renderLog({ contributor: CARA.user_id });

    expect(shownEntries()).toEqual(["Newest work.", "Kickoff meeting."]);
  });

  test("filters by a date range that includes both of its ends", async () => {
    await renderLog({ from: "2026-11-10", to: "2026-11-15" });

    expect(shownEntries()).toEqual(["Middle work.", "Kickoff meeting."]);
  });

  test("stays newest first with filters applied", async () => {
    await renderLog({ type: "work", from: "2026-11-01", to: "2026-11-30" });

    expect(shownEntries()).toEqual([
      "Newest work.",
      "Middle work.",
      "Oldest work.",
    ]);
  });

  test("shows the filters in use in the form", async () => {
    await renderLog({ type: "meeting", from: "2026-11-01" });

    const type = filterForm().getByLabelText("Type") as HTMLSelectElement;
    const from = filterForm().getByLabelText("From") as HTMLInputElement;
    expect(type.value).toBe("meeting");
    expect(from.value).toBe("2026-11-01");
  });

  test("says so when no entry matches the filters", async () => {
    await renderLog({ type: "retrospective" });

    expect(shownEntries()).toEqual([]);
    expect(
      projectLog().getByText("No entries match these filters."),
    ).toBeTruthy();
    expect(screen.queryByText(/No entries yet/)).toBeNull();
  });

  test("says the log is empty when the project has no entries at all", async () => {
    fakeSupabase({ entries: [], members: MEMBERS });

    render(await ProjectLog(onProject()));

    expect(projectLog().getByText(/No entries yet/)).toBeTruthy();
    expect(screen.queryByText("No entries match these filters.")).toBeNull();
  });
});

// The filters come from the URL, where anyone can type anything. The server
// checks them before it uses them.
describe("ProjectLog, filter values that are not valid", () => {
  test("ignores a type that is not on the list, and says so", async () => {
    await renderLog({ type: "task" });

    expect(shownEntries()).toEqual(NEWEST_FIRST);
    expect(filterForm().getByText("Choose a type from the list.")).toBeTruthy();
  });

  test("ignores a contributor who is not one of the project's contributors", async () => {
    await renderLog({ contributor: OLIVIA.user_id });

    expect(shownEntries()).toEqual(NEWEST_FIRST);
    expect(
      filterForm().getByText("Choose a contributor from the list."),
    ).toBeTruthy();
  });

  test("applies neither date when the range starts after it ends", async () => {
    await renderLog({ from: "2026-11-20", to: "2026-11-10" });

    expect(shownEntries()).toEqual(NEWEST_FIRST);
    expect(
      filterForm().getByText(
        "The start date must be on or before the end date.",
      ),
    ).toBeTruthy();
  });

  test("still applies the valid filters when another one is rejected", async () => {
    await renderLog({ type: "task", contributor: CARA.user_id });

    expect(shownEntries()).toEqual(["Newest work.", "Kickoff meeting."]);
  });
});

describe("ProjectLog, filters on a project the user is not a member of", () => {
  test("reads nothing but the membership, whatever the URL asks for", async () => {
    const { from, rpc } = fakeSupabase({
      membership: null,
      entries: LOG,
      members: MEMBERS,
    });

    render(
      await ProjectLog(
        onProject("someone-elses-project", {
          contributor: CARA.user_id,
          type: "work",
        }),
      ),
    );

    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("memberships");
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.queryByRole("form", { name: "Filter the log" })).toBeNull();
    expect(screen.queryByText(CARA.email)).toBeNull();
    expect(screen.queryByText("Newest work.")).toBeNull();
  });
});

// The overseer dashboard (#33) is linked only for the project's overseer.
describe("ProjectLog, the dashboard link", () => {
  test("the overseer gets a link to the project's dashboard", async () => {
    fakeSupabase({
      membership: { project_id: "project-id", role: "overseer" },
    });

    render(await ProjectLog(onProject()));

    const link = screen.getByRole("link", {
      name: "Dashboard: planned and logged hours",
    });
    expect(link.getAttribute("href")).toBe("/projects/project-id/dashboard");
  });

  test("a contributor gets no dashboard link", async () => {
    fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(
      screen.queryByRole("link", {
        name: "Dashboard: planned and logged hours",
      }),
    ).toBeNull();
  });
});

// #81: the overseer replaces the invite code and removes contributors. A
// removed contributor's entries stay in the log, marked "(removed)".
describe("ProjectLog, removed contributors and the overseer's controls", () => {
  const OVERSEER_MEMBERSHIP = {
    project_id: MEMBERSHIP.project_id,
    role: "overseer",
  };
  const MEMBERS: MemberRow[] = [
    { user_id: "carl-id", email: "carl@example.com", role: "contributor" },
    { user_id: "olga-id", email: "olga@example.com", role: "overseer" },
    {
      user_id: "rita-id",
      email: "rita@example.com",
      role: "contributor",
      removed: true,
    },
  ];
  const RITAS_ENTRY = {
    ...ENTRY,
    id: "rita-entry",
    author_id: "rita-id",
    details: "Rita's work.",
  };

  test("the overseer gets Replace code and a Remove button per current contributor", async () => {
    fakeSupabase({ membership: OVERSEER_MEMBERSHIP, members: MEMBERS });

    render(await ProjectLog(onProject()));

    expect(screen.getByRole("button", { name: "Replace code" })).toBeTruthy();
    const section = within(
      screen.getByRole("region", { name: "Contributors" }),
    );
    expect(
      section.getByRole("button", { name: "Remove carl@example.com" }),
    ).toBeTruthy();
    expect(section.getByText("rita@example.com (removed)")).toBeTruthy();
    expect(
      section.queryByRole("button", { name: "Remove rita@example.com" }),
    ).toBeNull();
    // The overseer is not a contributor, so cannot be removed.
    expect(section.queryByText("olga@example.com")).toBeNull();
  });

  test("a contributor gets neither control", async () => {
    fakeSupabase({ members: MEMBERS });

    render(await ProjectLog(onProject()));

    expect(screen.queryByRole("button", { name: "Replace code" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Contributors" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Remove carl@example.com" }),
    ).toBeNull();
  });

  test("a removed contributor's entries stay in the log, marked (removed)", async () => {
    fakeSupabase({ entries: [RITAS_ENTRY], members: MEMBERS });

    render(await ProjectLog(onProject()));

    const item = screen.getByText("Rita's work.").closest("li");
    if (!item) throw new Error("The entry is not in a list item.");
    expect(within(item).getByText("rita@example.com (removed)")).toBeTruthy();
  });

  test("the contributor filter keeps a removed contributor, marked (removed)", async () => {
    fakeSupabase({ members: MEMBERS });

    render(await ProjectLog(onProject()));

    expect(
      screen.getByRole("option", { name: "rita@example.com (removed)" }),
    ).toBeTruthy();
  });
});

// Access is enforced twice (#81): the page itself treats a removed
// membership as none, whatever the database returns.
describe("ProjectLog, a removed contributor", () => {
  test("gets the not-found answer and nothing but the membership is read", async () => {
    const { from, rpc } = fakeSupabase({
      membership: { ...MEMBERSHIP, removed_at: "2026-12-07T10:00:00Z" },
    });

    render(await ProjectLog(onProject()));

    expect(
      screen.getByText(
        "This project does not exist, or you are not a member of it.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Capstone" })).toBeNull();
    expect(from).toHaveBeenCalledTimes(1);
    expect(rpc).not.toHaveBeenCalled();
  });

  test("the membership lookup asks for removed_at", async () => {
    const { memberships } = fakeSupabase({});

    render(await ProjectLog(onProject()));

    expect(memberships.select).toHaveBeenCalledWith(
      "project_id, role, removed_at",
    );
  });
});

import { cleanup, render, screen, within } from "@testing-library/react";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { OverseerDashboard } from "@/app/overseer-dashboard";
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
vi.mock("@/app/dashboard-actions", () => ({ setPlannedHours: vi.fn() }));
vi.mock("@/app/auth-actions", () => ({ signOut: vi.fn() }));

const PROJECT_ID = "project-id";
const OVERSEER = { id: "olivia-id", email: "olivia@example.com" };

type MemberRow = {
  user_id: string;
  email: string;
  role: string;
  removed?: boolean;
};
type EntryRow = {
  author_id: string;
  entry_date: string;
  hours: number | string;
  type: string;
};

const MEMBERS: MemberRow[] = [
  { user_id: "cara-id", email: "cara@example.com", role: "contributor" },
  { user_id: "carl-id", email: "carl@example.com", role: "contributor" },
  { user_id: OVERSEER.id, email: OVERSEER.email, role: "overseer" },
];

const PLANNED = [
  { user_id: "cara-id", planned_hours: 10 },
  { user_id: "carl-id", planned_hours: null },
  { user_id: OVERSEER.id, planned_hours: null },
];

const ENTRIES: EntryRow[] = [
  { author_id: "cara-id", entry_date: "2026-11-10", hours: 3, type: "work" },
  { author_id: "cara-id", entry_date: "2026-11-11", hours: 1, type: "meeting" },
  // numeric columns can arrive as text.
  {
    author_id: "carl-id",
    entry_date: "2026-11-12",
    hours: "4.00",
    type: "work",
  },
];

type Result = { data: unknown; error: { message: string } | null };
const ok = (data: unknown): Result => ({ data, error: null });

type FakeOptions = {
  user?: { id: string; email?: string } | null;
  membership?: {
    project_id: string;
    role: string;
    removed_at?: string | null;
  } | null;
  members?: Result;
  planned?: Result;
  entries?: Result;
  project?: Result;
};

// The API returns at most this many rows per request (max_rows in
// supabase/config.toml).
const MAX_ROWS = 1000;

// The entries query, which the dashboard reads page by page with range().
// Like PostgREST, each page holds at most MAX_ROWS rows.
function entriesQueryFor(entries: Result) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.range = vi.fn((from: number, to: number) => {
    if (entries.error || !Array.isArray(entries.data)) {
      return Promise.resolve(entries);
    }
    const end = Math.min(to + 1, from + MAX_ROWS);
    return Promise.resolve(ok(entries.data.slice(from, end)));
  });
  return chain;
}

// A query chain. Queries that end in overrideTypes resolve with `single`;
// queries that are awaited as they are resolve with `list`.
function query(single: Result, list: Result = single) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "limit", "order", "maybeSingle"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.overrideTypes = vi.fn(() => Promise.resolve(single));
  chain.then = (
    resolve: (value: Result) => unknown,
    reject: (reason: unknown) => unknown,
  ) => Promise.resolve(list).then(resolve, reject);
  return chain;
}

function fakeSupabase({
  user = OVERSEER,
  membership = { project_id: PROJECT_ID, role: "overseer" },
  members = ok(MEMBERS),
  planned = ok(PLANNED),
  entries = ok(ENTRIES),
  project = ok({ name: "Capstone" }),
}: FakeOptions = {}) {
  // The user's own membership ends in overrideTypes; the planned hours are
  // read from the same table and awaited as they are.
  const memberships = query(ok(membership), planned);
  const entriesQuery = entriesQueryFor(entries);
  const from = vi.fn((table: string) => {
    if (table === "memberships") return memberships;
    if (table === "projects") return query(project);
    return entriesQuery;
  });
  const rpc = vi.fn(() => Promise.resolve(members));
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
  return { from, rpc, memberships, entriesQuery };
}

const onProject = (projectId = PROJECT_ID) => ({
  params: Promise.resolve({ projectId }),
});

function rowFor(email: string) {
  const header = screen.getByRole("rowheader", { name: email });
  const row = header.closest("tr");
  if (!row) throw new Error("The row header is not in a row.");
  return within(row);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(cleanup);

describe("OverseerDashboard, who can open it", () => {
  test("a signed-out visitor is sent to sign in, and nothing is read", async () => {
    const { from, rpc } = fakeSupabase({ user: null });

    await expect(OverseerDashboard(onProject())).rejects.toThrow(
      "NEXT_REDIRECT",
    );

    expect(redirect).toHaveBeenCalledWith("/sign-in");
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("looks up the signed-in user's membership in the project from the URL", async () => {
    const { memberships } = fakeSupabase();

    render(await OverseerDashboard(onProject()));

    expect(memberships.eq).toHaveBeenCalledWith("user_id", OVERSEER.id);
    expect(memberships.eq).toHaveBeenCalledWith("project_id", PROJECT_ID);
  });

  test("a non-member gets the not-found answer, without the project's name or any numbers", async () => {
    const { from, rpc } = fakeSupabase({ membership: null });

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByText(
        "This project does not exist, or you are not a member of it.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/Capstone/)).toBeNull();
    expect(from).not.toHaveBeenCalledWith("projects");
    expect(from).not.toHaveBeenCalledWith("entries");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a contributor is told the dashboard is the overseer's, and no summary is read", async () => {
    const { from, rpc } = fakeSupabase({
      user: { id: "carl-id", email: "carl@example.com" },
      membership: { project_id: PROJECT_ID, role: "contributor" },
    });

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByText("Only the project's overseer can see this dashboard."),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Back to the project" })
        .getAttribute("href"),
    ).toBe("/projects/project-id");
    expect(screen.queryByRole("table")).toBeNull();
    expect(from).not.toHaveBeenCalledWith("entries");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a membership with a role the app does not know is no membership", async () => {
    fakeSupabase({ membership: { project_id: PROJECT_ID, role: "admin" } });

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByText(
        "This project does not exist, or you are not a member of it.",
      ),
    ).toBeTruthy();
  });
});

describe("OverseerDashboard, the summary", () => {
  test("shows each contributor's planned, logged, difference, share and counts by type", async () => {
    fakeSupabase();

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByRole("heading", { name: "Capstone: dashboard" }),
    ).toBeTruthy();

    const cara = rowFor("cara@example.com");
    expect(
      (
        cara.getByLabelText(
          "Planned hours for cara@example.com",
        ) as HTMLInputElement
      ).value,
    ).toBe("10");
    const caraCells = cara.getAllByRole("cell").map((c) => c.textContent);
    expect(caraCells.slice(1)).toEqual(["4", "6", "50%", "Work 1 · Meeting 1"]);
  });

  test("an unset plan shows an empty field and no difference", async () => {
    fakeSupabase();

    render(await OverseerDashboard(onProject()));

    const carl = rowFor("carl@example.com");
    expect(
      (
        carl.getByLabelText(
          "Planned hours for carl@example.com",
        ) as HTMLInputElement
      ).value,
    ).toBe("");
    const carlCells = carl.getAllByRole("cell").map((c) => c.textContent);
    expect(carlCells.slice(1)).toEqual(["4", "Not set", "50%", "Work 1"]);
  });

  test("over plan shows a negative difference", async () => {
    fakeSupabase({
      planned: ok([{ user_id: "cara-id", planned_hours: 3 }]),
    });

    render(await OverseerDashboard(onProject()));

    const cells = rowFor("cara@example.com")
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cells[2]).toBe("-1");
  });

  // Red for over plan (#43), with the minus sign and a note below the table,
  // so color is not the only signal.
  test("marks an over-plan difference and explains it below the table", async () => {
    fakeSupabase({
      planned: ok([
        { user_id: "cara-id", planned_hours: 3 },
        { user_id: "carl-id", planned_hours: 10 },
      ]),
    });

    render(await OverseerDashboard(onProject()));

    const over = rowFor("cara@example.com").getAllByRole("cell")[2];
    const under = rowFor("carl@example.com").getAllByRole("cell")[2];
    expect(over.getAttribute("data-over-plan")).toBe("true");
    expect(under.getAttribute("data-over-plan")).toBeNull();
    expect(
      screen.getByText(
        "A negative difference means more hours logged than planned, shown in red.",
      ),
    ).toBeTruthy();
  });

  test("shows the total logged hours", async () => {
    fakeSupabase();

    render(await OverseerDashboard(onProject()));

    const total = screen
      .getByRole("rowheader", { name: "Total" })
      .closest("tr");
    if (!total) throw new Error("No total row.");
    expect(within(total).getByText("8")).toBeTruthy();
  });

  test("the overseer is not a row", async () => {
    fakeSupabase();

    render(await OverseerDashboard(onProject()));

    expect(
      screen.queryByRole("rowheader", { name: OVERSEER.email }),
    ).toBeNull();
  });

  test("with no hours logged, every share is 0% and counts say so", async () => {
    fakeSupabase({ entries: ok([]) });

    render(await OverseerDashboard(onProject()));

    for (const email of ["cara@example.com", "carl@example.com"]) {
      const cells = rowFor(email)
        .getAllByRole("cell")
        .map((c) => c.textContent);
      expect(cells[3]).toBe("0%");
      expect(cells[4]).toBe("No entries");
    }
  });

  test("with no contributors yet, says so", async () => {
    fakeSupabase({
      members: ok([MEMBERS[2]]),
      entries: ok([]),
    });

    render(await OverseerDashboard(onProject()));

    expect(screen.getByText("No contributors have joined yet.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  test("reads the members through project_members for this project", async () => {
    const { rpc } = fakeSupabase();

    render(await OverseerDashboard(onProject()));

    expect(rpc).toHaveBeenCalledWith("project_members", {
      p_project_id: PROJECT_ID,
    });
  });

  test.each(["members", "planned", "entries"] as const)(
    "says the dashboard could not be loaded when the %s fail to load",
    async (which) => {
      fakeSupabase({ [which]: { data: null, error: { message: "boom" } } });

      render(await OverseerDashboard(onProject()));

      expect(
        screen.getByText("The dashboard could not be loaded."),
      ).toBeTruthy();
      expect(screen.queryByRole("table")).toBeNull();
      expect(console.error).toHaveBeenCalledWith(
        "Loading the dashboard failed:",
        "boom",
      );
    },
  );
});

describe("OverseerDashboard, reading every entry", () => {
  // More entries than one request returns: every one must be summed, or the
  // PRD rule "logged hours equal the sum of the entry hours" fails.
  test("sums entries across more than one page", async () => {
    const many: EntryRow[] = Array.from({ length: 2500 }, (_, i) => ({
      author_id: i < 2000 ? "cara-id" : "carl-id",
      entry_date: "2026-11-10",
      hours: 1,
      type: "work",
    }));
    const { entriesQuery } = fakeSupabase({ entries: ok(many) });

    render(await OverseerDashboard(onProject()));

    const cara = rowFor("cara@example.com")
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cara.slice(1)).toEqual(["2000", "-1990", "80%", "Work 2000"]);
    const carl = rowFor("carl@example.com")
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(carl.slice(1)).toEqual(["500", "Not set", "20%", "Work 500"]);

    // Pages follow each other with no gap, in a stable order, until an
    // empty page.
    expect(entriesQuery.order).toHaveBeenCalledWith("id");
    expect(vi.mocked(entriesQuery.range as () => unknown).mock.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
      [2500, 3499],
    ]);
  });

  test("keeps every row when the server returns fewer than a page", async () => {
    // 1500 entries, but pages of 1000 come back as 1000 then 500: a short
    // page is not taken as the end.
    const many: EntryRow[] = Array.from({ length: 1500 }, () => ({
      author_id: "cara-id",
      entry_date: "2026-11-10",
      hours: 0.5,
      type: "work",
    }));
    fakeSupabase({ entries: ok(many) });

    render(await OverseerDashboard(onProject()));

    const cells = rowFor("cara@example.com")
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cells[1]).toBe("750");
  });

  test("an error on a later page fails the whole dashboard", async () => {
    const { entriesQuery } = fakeSupabase({
      entries: ok(
        Array.from({ length: 1000 }, () => ({
          author_id: "cara-id",
          entry_date: "2026-11-10",
          hours: 1,
          type: "work",
        })),
      ),
    });
    vi.mocked(entriesQuery.range as () => Promise<Result>)
      .mockImplementationOnce(() =>
        Promise.resolve(
          ok(
            Array.from({ length: 1000 }, () => ({
              author_id: "cara-id",
              entry_date: "2026-11-10",
              hours: 1,
              type: "work",
            })),
          ),
        ),
      )
      .mockImplementationOnce(() =>
        Promise.resolve({ data: null, error: { message: "boom" } }),
      );

    render(await OverseerDashboard(onProject()));

    expect(screen.getByText("The dashboard could not be loaded.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("OverseerDashboard, the project name", () => {
  test("a failed name load is logged, and the dashboard is still shown", async () => {
    fakeSupabase({
      project: { data: null, error: { message: "name query failed" } },
    });

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByRole("heading", { name: "Your project: dashboard" }),
    ).toBeTruthy();
    expect(screen.getByRole("table")).toBeTruthy();
    expect(console.error).toHaveBeenCalledWith(
      "Loading the project name failed:",
      "name query failed",
    );
  });
});

// #81: a removed contributor's entries and planned hours still count,
// marked "(removed)", and their planned hours cannot change until they
// rejoin.
describe("OverseerDashboard, a removed contributor", () => {
  test("their row is kept and marked, their hours count, and their plan is read-only", async () => {
    fakeSupabase({
      members: ok([MEMBERS[0], { ...MEMBERS[1], removed: true }, MEMBERS[2]]),
      planned: ok([
        { user_id: "cara-id", planned_hours: 10 },
        { user_id: "carl-id", planned_hours: 6 },
      ]),
    });

    render(await OverseerDashboard(onProject()));

    const carl = rowFor("carl@example.com (removed)");
    // Carl logged 4 of the 8 hours: his hours and share still count.
    expect(carl.getByText("4")).toBeTruthy();
    expect(carl.getByText("50%")).toBeTruthy();
    // Planned 6, so planned minus logged is 2, and the plan is shown as text.
    expect(carl.getByText("6")).toBeTruthy();
    expect(carl.getByText("2")).toBeTruthy();
    expect(carl.queryByRole("spinbutton")).toBeNull();
    // A current contributor still gets the form.
    expect(
      rowFor("cara@example.com").getByRole("spinbutton", {
        name: "Planned hours for cara@example.com",
      }),
    ).toBeTruthy();
  });
});

// Access is enforced twice (#81): the dashboard itself treats a removed
// membership as none, whatever the database returns.
describe("OverseerDashboard, a removed membership", () => {
  test("gets the not-found answer and no summary is read", async () => {
    const { from, rpc } = fakeSupabase({
      membership: {
        project_id: PROJECT_ID,
        role: "overseer",
        removed_at: "2026-12-07T10:00:00Z",
      },
    });

    render(await OverseerDashboard(onProject()));

    expect(
      screen.getByText(
        "This project does not exist, or you are not a member of it.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(from).toHaveBeenCalledTimes(1);
    expect(rpc).not.toHaveBeenCalled();
  });
});

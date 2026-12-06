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

type MemberRow = { user_id: string; email: string; role: string };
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
  membership?: { project_id: string; role: string } | null;
  members?: Result;
  planned?: Result;
  entries?: Result;
};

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
}: FakeOptions = {}) {
  // The user's own membership ends in overrideTypes; the planned hours are
  // read from the same table and awaited as they are.
  const memberships = query(ok(membership), planned);
  const entriesQuery = query(entries);
  const from = vi.fn((table: string) => {
    if (table === "memberships") return memberships;
    if (table === "projects") return query(ok({ name: "Capstone" }));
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
  return { from, rpc, memberships };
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

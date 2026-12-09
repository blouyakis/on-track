import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProjectLog } from "@/app/project-log";
import { ReportDownload } from "@/components/report-download";
import { createClient } from "@/utils/supabase/server";

// The Reports section of the project page. Kept apart from
// project-log.test.tsx so the overseer dashboard (#33) and the reports (#34)
// do not edit the same test file.

// The database layer is mocked at the boundary, as in project-log.test.tsx.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));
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
// The form itself is tested in report-download.test.tsx. Here it is a stub,
// so the test can see exactly what the page hands it.
vi.mock("@/components/report-download", () => ({
  ReportDownload: vi.fn(() => <p>Report form</p>),
}));

const USER = { id: "user-id", email: "cara@example.com" };
const PROJECT_ID = "project-id";

const entry = (id: string, type: string, entry_date: string) => ({
  id,
  author_id: USER.id,
  entry_date,
  hours: 1,
  type,
  details: `Details of ${id}`,
  link: null,
  attendees: null,
  decisions: null,
  action_items: null,
  created_at: `${entry_date}T12:00:00Z`,
});

const ENTRIES = [
  entry("work-entry", "work", "2026-11-14"),
  entry("meeting-entry", "meeting", "2026-11-12"),
];

const MEMBERS = [
  { user_id: USER.id, email: USER.email, role: "contributor" },
  { user_id: "olga-id", email: "olga@example.com", role: "overseer" },
  { user_id: "dan-id", email: "dan@example.com", role: "contributor" },
];

function query(result: unknown) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "limit", "order", "maybeSingle"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.overrideTypes = vi.fn(() => Promise.resolve(result));
  return chain;
}

// Planned hours as memberships returns them: numeric can arrive as text,
// and an unset value is null.
const PLANNED = [
  { user_id: USER.id, planned_hours: "20.5" },
  { user_id: "olga-id", planned_hours: null },
  { user_id: "dan-id", planned_hours: null },
];

// memberships is read twice: the viewer's own membership, and every
// membership's planned hours. The columns asked for tell them apart.
// Every column list asked of memberships, so a test can see which reads ran.
const membershipSelects = vi.fn();

function membershipsQuery(
  role: string | null,
  plannedFail: boolean,
  planned: readonly unknown[] = PLANNED,
) {
  const chain = query(null);
  let columns = "";
  chain.select = vi.fn((asked: string) => {
    columns = asked;
    membershipSelects(asked);
    return chain;
  });
  chain.overrideTypes = vi.fn(() =>
    Promise.resolve(
      columns.includes("planned_hours")
        ? plannedFail
          ? { data: null, error: { message: "timeout" } }
          : { data: planned, error: null }
        : { data: role ? { project_id: PROJECT_ID, role } : null, error: null },
    ),
  );
  return chain;
}

function fakeSupabase(
  role: string | null,
  membersFail = false,
  plannedFail = false,
  data: { members?: readonly unknown[]; planned?: readonly unknown[] } = {},
) {
  const from = vi.fn((table: string) => {
    if (table === "memberships") {
      return membershipsQuery(role, plannedFail, data.planned);
    }
    if (table === "projects") return query({ data: { name: "Capstone" } });
    return query({ data: ENTRIES, error: null });
  });
  const rpc = vi.fn((name: string) =>
    Promise.resolve(
      name === "project_members"
        ? membersFail
          ? { data: null, error: { message: "timeout" } }
          : { data: data.members ?? MEMBERS, error: null }
        : { data: "K7QXM-2RDTP", error: null },
    ),
  );
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: USER }, error: null }),
    },
    from,
    rpc,
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  return { from, rpc };
}

function onProject(searchParams: Record<string, string> = {}) {
  return {
    params: Promise.resolve({ projectId: PROJECT_ID }),
    searchParams: Promise.resolve(searchParams),
  };
}

// The props of the last render of the report form.
function reportProps() {
  const calls = vi.mocked(ReportDownload).mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  return calls[calls.length - 1][0];
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("ProjectLog, the Reports section", () => {
  test.each(["contributor", "overseer"])(
    "is shown to the project's %s",
    async (role) => {
      fakeSupabase(role);

      render(await ProjectLog(onProject()));

      expect(screen.getByRole("heading", { name: "Reports" })).toBeTruthy();
      expect(screen.getByText("Report form")).toBeTruthy();
    },
  );

  test("is not shown to a user with no membership, and nothing else is either", async () => {
    const { rpc } = fakeSupabase(null);

    render(await ProjectLog(onProject()));

    expect(screen.queryByRole("heading", { name: "Reports" })).toBeNull();
    expect(screen.queryByText("Capstone")).toBeNull();
    expect(screen.queryByText("Details of work-entry")).toBeNull();
    expect(ReportDownload).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalledWith("project_members", expect.anything());
    // Planned hours are read only after the membership check.
    expect(membershipSelects).not.toHaveBeenCalledWith(
      expect.stringContaining("planned_hours"),
    );
  });

  // #115 moved the section from the bottom of the page to the top, so a
  // report can be downloaded without scrolling past every entry.
  test.each(["contributor", "overseer"] as const)(
    "is the first section of the page for a %s",
    async (role) => {
      fakeSupabase(role);

      render(await ProjectLog(onProject()));

      const headings = screen.getAllByRole("heading", { level: 3 });
      expect(headings[0].textContent).toBe("Reports");
    },
  );

  test("hands the form the project's name and every member, overseer included", async () => {
    fakeSupabase("overseer");

    render(await ProjectLog(onProject()));

    expect(reportProps().projectName).toBe("Capstone");
    expect(reportProps().members).toEqual([
      {
        userId: USER.id,
        email: USER.email,
        role: "contributor",
        plannedHours: 20.5,
      },
      {
        userId: "olga-id",
        email: "olga@example.com",
        role: "overseer",
        plannedHours: null,
      },
      {
        userId: "dan-id",
        email: "dan@example.com",
        role: "contributor",
        plannedHours: null,
      },
    ]);
  });

  // Contributors can read their project's memberships (Row Level Security),
  // so the summary report shows planned hours to both roles.
  test.each(["contributor", "overseer"])(
    "hands a %s's form each contributor's planned hours",
    async (role) => {
      fakeSupabase(role);

      render(await ProjectLog(onProject()));

      expect(
        reportProps().members.map((member) => member.plannedHours),
      ).toEqual([20.5, null, null]);
      expect(membershipSelects).toHaveBeenCalledWith("user_id, planned_hours");
    },
  );

  // #81 marks a removed contributor; #115 adds planned hours. Both reach the
  // reports, so the PDFs say "(removed)" and keep that contributor's plan.
  test("hands the form a removed contributor marked removed, with their planned hours", async () => {
    fakeSupabase("overseer", false, false, {
      members: [MEMBERS[0], MEMBERS[1], { ...MEMBERS[2], removed: true }],
      planned: [
        ...PLANNED.slice(0, 2),
        { user_id: "dan-id", planned_hours: 6 },
      ],
    });

    render(await ProjectLog(onProject()));

    expect(reportProps().members[2]).toEqual({
      userId: "dan-id",
      email: "dan@example.com",
      role: "contributor",
      plannedHours: 6,
      removed: true,
    });
    expect(reportProps().members[0]).not.toHaveProperty("removed");
  });

  test("offers no report when the planned hours could not be loaded, since the summary would be wrong", async () => {
    fakeSupabase("contributor", false, true);

    render(await ProjectLog(onProject()));

    expect(ReportDownload).not.toHaveBeenCalled();
    expect(screen.getByText(/Reports are unavailable/)).toBeTruthy();
    expect(screen.getByText("Details of work-entry")).toBeTruthy();
  });

  test("hands the form every entry, not only the ones the log's filters show", async () => {
    fakeSupabase("contributor");

    render(await ProjectLog(onProject({ type: "work" })));

    // The log itself is filtered...
    expect(screen.queryByText("Details of meeting-entry")).toBeNull();
    // ...but the report gets both entries, newest first.
    expect(reportProps().entries.map((e) => e.id)).toEqual([
      "work-entry",
      "meeting-entry",
    ]);
  });

  test("offers no report, and says why, when the members cannot be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeSupabase("contributor", true);

    render(await ProjectLog(onProject()));

    expect(screen.getByRole("heading", { name: "Reports" })).toBeTruthy();
    expect(
      screen.getByText(
        "Reports are unavailable because the project's members could not be loaded. Reload the page to try again.",
      ),
    ).toBeTruthy();
    expect(ReportDownload).not.toHaveBeenCalled();
    // The log itself is still shown.
    expect(screen.getByText("Details of work-entry")).toBeTruthy();
    vi.mocked(console.error).mockRestore();
  });
});

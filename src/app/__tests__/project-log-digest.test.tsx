import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProjectLog } from "@/app/project-log";
import { ProjectDigest } from "@/components/project-digest";
import { createClient } from "@/utils/supabase/server";

// The Project digest section of the project page (#48). Kept apart from
// project-log.test.tsx, like the Reports section's tests.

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
vi.mock("@/components/report-download", () => ({
  ReportDownload: vi.fn(() => <p>Report form</p>),
}));
// The section itself is tested in project-digest.test.tsx. Here it is a
// stub, so the test can see exactly what the page hands it.
vi.mock("@/components/project-digest", () => ({
  ProjectDigest: vi.fn(() => <p>Digest section</p>),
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
  runsLeft: { data: unknown; error: { message: string } | null } = {
    data: 1,
    error: null,
  },
) {
  const membersFail = false;
  const plannedFail = false;
  const data: { members?: readonly unknown[]; planned?: readonly unknown[] } =
    {};
  const from = vi.fn((table: string) => {
    if (table === "memberships") {
      return membershipsQuery(role, plannedFail, data.planned);
    }
    if (table === "projects") return query({ data: { name: "Capstone" } });
    return query({ data: ENTRIES, error: null });
  });
  const rpc = vi.fn((name: string) =>
    Promise.resolve(
      name === "digest_runs_left"
        ? runsLeft
        : name === "project_members"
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

function digestProps() {
  const calls = vi.mocked(ProjectDigest).mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  return calls[calls.length - 1][0];
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(cleanup);

describe("ProjectLog, the Project digest section", () => {
  // PRD: every member, contributor or overseer, can get a digest.
  test.each(["contributor", "overseer"])(
    "is shown to the project's %s",
    async (role) => {
      fakeSupabase(role);

      render(await ProjectLog(onProject()));

      expect(
        screen.getByRole("heading", { name: "Project digest" }),
      ).toBeTruthy();
      expect(screen.getByText("Digest section")).toBeTruthy();
    },
  );

  test("comes right after Reports", async () => {
    fakeSupabase("contributor");

    render(await ProjectLog(onProject()));

    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(headings.slice(0, 2)).toEqual(["Reports", "Project digest"]);
  });

  test("is given this project and the member's own digests left today", async () => {
    const { rpc } = fakeSupabase("contributor", { data: 1, error: null });

    render(await ProjectLog(onProject()));

    expect(rpc).toHaveBeenCalledWith("digest_runs_left", {
      p_project_id: PROJECT_ID,
    });
    expect(digestProps()).toEqual({
      projectId: PROJECT_ID,
      initialRunsLeft: 1,
    });
  });

  test("gets no count when it cannot be read, and the page still shows", async () => {
    fakeSupabase("contributor", { data: null, error: { message: "timeout" } });

    render(await ProjectLog(onProject()));

    expect(digestProps().initialRunsLeft).toBeNull();
    expect(screen.getByText("Details of work-entry")).toBeTruthy();
  });

  test("is not shown to a user with no membership, and no count is read", async () => {
    const { rpc } = fakeSupabase(null);

    render(await ProjectLog(onProject()));

    expect(
      screen.queryByRole("heading", { name: "Project digest" }),
    ).toBeNull();
    expect(ProjectDigest).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalledWith("digest_runs_left", expect.anything());
  });
});

import { refresh } from "next/cache";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setPlannedHours } from "@/app/dashboard-actions";
import { initialPlannedHoursFormState } from "@/app/planned-hours-form-state";
import { createClient } from "@/utils/supabase/server";

// The database layer is mocked at the boundary: the action only ever sees
// this fake Supabase client.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const OVERSEER_ID = "overseer-from-session";
const CONTRIBUTOR_ID = "contributor-id";
const PROJECT_ID = "project-id";

type MembershipRow = {
  user_id: string;
  project_id: string;
  role: string;
  removed_at?: string | null;
};

const OVERSEER: MembershipRow = {
  user_id: OVERSEER_ID,
  project_id: PROJECT_ID,
  role: "overseer",
};
const CONTRIBUTOR: MembershipRow = {
  user_id: CONTRIBUTOR_ID,
  project_id: PROJECT_ID,
  role: "contributor",
};

type FakeOptions = {
  user?: { id: string } | null;
  // The membership rows the database returns to this user.
  memberships?: MembershipRow[];
  membershipsError?: { message: string } | null;
  // What set_planned_hours returns.
  rpcData?: unknown;
  rpcError?: { message: string } | null;
};

function fakeSupabase({
  user = { id: OVERSEER_ID },
  memberships = [OVERSEER, CONTRIBUTOR],
  membershipsError = null,
  rpcData = true,
  rpcError = null,
}: FakeOptions = {}) {
  const membershipsQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockResolvedValue({
      data: membershipsError ? null : memberships,
      error: membershipsError,
    }),
  };
  const rpc = vi.fn().mockResolvedValue({
    data: rpcError ? null : rpcData,
    error: rpcError,
  });
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    },
    from: vi.fn(() => membershipsQuery),
    rpc,
  };
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return { rpc, membershipsQuery };
}

function form(plannedHours: string) {
  const data = new FormData();
  data.set("planned_hours", plannedHours);
  return data;
}

const initial = initialPlannedHoursFormState(null);

function submit(
  plannedHours: string,
  projectId = PROJECT_ID,
  contributorId = CONTRIBUTOR_ID,
) {
  return setPlannedHours(projectId, contributorId, initial, form(plannedHours));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("setPlannedHours: who may set them", () => {
  test("nobody signed in: an error, and nothing is read or saved", async () => {
    const { rpc, membershipsQuery } = fakeSupabase({ user: null });

    const state = await submit("20");

    expect(state).toMatchObject({
      status: "error",
      message: "Sign in to set planned hours.",
      value: "20",
    });
    expect(membershipsQuery.select).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  // The memberships are looked up for the user in the session, not for any
  // id the browser sent.
  test("looks up the memberships of the session's user and the contributor", async () => {
    const { membershipsQuery } = fakeSupabase();

    await submit("20");

    expect(membershipsQuery.eq).toHaveBeenCalledWith("project_id", PROJECT_ID);
    expect(membershipsQuery.in).toHaveBeenCalledWith("user_id", [
      OVERSEER_ID,
      CONTRIBUTOR_ID,
    ]);
  });

  test("a contributor is refused, and nothing is saved", async () => {
    const { rpc } = fakeSupabase({
      user: { id: CONTRIBUTOR_ID },
      memberships: [CONTRIBUTOR],
    });

    const state = await submit("20");

    expect(state).toMatchObject({
      status: "error",
      message:
        "Only the project's overseer can set a contributor's planned hours.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a user with no membership in the project is refused", async () => {
    const { rpc } = fakeSupabase({
      user: { id: "stranger" },
      // Row Level Security shows a non-member no memberships at all.
      memberships: [],
    });

    const state = await submit("20");

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("the overseer cannot set planned hours for themselves", async () => {
    const { rpc } = fakeSupabase({ memberships: [OVERSEER] });

    const state = await submit("20", PROJECT_ID, OVERSEER_ID);

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("the overseer cannot set them for someone not in the project", async () => {
    const { rpc } = fakeSupabase({ memberships: [OVERSEER] });

    const state = await submit("20", PROJECT_ID, "someone-else");

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  // While a contributor is removed (#81), their planned hours stay as they
  // were until they rejoin.
  test("the overseer cannot set them for a removed contributor", async () => {
    const { rpc } = fakeSupabase({
      memberships: [
        OVERSEER,
        { ...CONTRIBUTOR, removed_at: "2026-12-07T10:00:00Z" },
      ],
    });

    const state = await submit("20");

    expect(state).toMatchObject({
      status: "error",
      message:
        "Only the project's overseer can set a contributor's planned hours.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("an empty project or contributor id is refused without a lookup", async () => {
    const { rpc, membershipsQuery } = fakeSupabase();

    expect((await submit("20", "", CONTRIBUTOR_ID)).status).toBe("error");
    expect((await submit("20", PROJECT_ID, "")).status).toBe("error");
    expect(membershipsQuery.select).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a failed membership lookup is treated as no membership", async () => {
    const { rpc } = fakeSupabase({
      membershipsError: { message: "connection refused" },
    });

    const state = await submit("20");

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a membership row with an unknown role is no membership", async () => {
    const { rpc } = fakeSupabase({
      memberships: [{ ...OVERSEER, role: "admin" }, CONTRIBUTOR],
    });

    expect((await submit("20")).status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("setPlannedHours: the value is checked on the server", () => {
  test.each([
    ["ten", "Planned hours must be a number."],
    ["-1", "Planned hours cannot be negative."],
    ["1.255", "Planned hours can have at most two decimal places."],
    ["10000.01", "Planned hours cannot be more than 10000."],
  ])("%j gives a field error and nothing is saved", async (typed, message) => {
    const { rpc } = fakeSupabase();

    const state = await submit(typed);

    expect(state).toEqual({
      status: "error",
      message: null,
      fieldError: message,
      value: typed,
    });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("setPlannedHours: saving", () => {
  test("saves the parsed value through the database function and refreshes", async () => {
    const { rpc } = fakeSupabase();

    const state = await submit(" 12.5 ");

    expect(rpc).toHaveBeenCalledWith("set_planned_hours", {
      p_project_id: PROJECT_ID,
      p_user_id: CONTRIBUTOR_ID,
      p_planned_hours: 12.5,
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(state).toEqual({
      status: "saved",
      message: "Planned hours saved.",
      fieldError: null,
      value: "12.5",
    });
  });

  test("an empty value clears the planned hours", async () => {
    const { rpc } = fakeSupabase();

    const state = await submit("");

    expect(rpc).toHaveBeenCalledWith(
      "set_planned_hours",
      expect.objectContaining({ p_planned_hours: null }),
    );
    expect(state).toMatchObject({ status: "saved", value: "" });
  });

  test("a database error gives a generic message and logs no values", async () => {
    fakeSupabase({ rpcError: { message: "boom" } });

    const state = await submit("20");

    expect(state).toMatchObject({
      status: "error",
      message: "The planned hours could not be saved. Try again.",
      value: "20",
    });
    expect(refresh).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      "Setting planned hours failed:",
      "boom",
    );
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).not.toContain("20");
    expect(logged).not.toContain(CONTRIBUTOR_ID);
  });

  // The database refused, for example because the membership changed
  // between the lookup and the save.
  test("a refusal from the database gives the same generic message", async () => {
    fakeSupabase({ rpcData: false });

    const state = await submit("20");

    expect(state).toMatchObject({
      status: "error",
      message: "The planned hours could not be saved. Try again.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});

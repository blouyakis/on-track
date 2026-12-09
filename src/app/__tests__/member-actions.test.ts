import { refresh } from "next/cache";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { initialMemberActionState } from "@/app/member-action-state";
import { removeMember, replaceInviteCode } from "@/app/member-actions";
import { createClient } from "@/utils/supabase/server";

// The database layer is mocked at the boundary: the actions only ever see
// this fake Supabase client.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

// The ids are UUIDs, as the database makes them: the actions refuse anything
// else before asking the database.
const OVERSEER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CONTRIBUTOR_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const OTHER_CONTRIBUTOR_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const PROJECT_ID = "10000000-0000-4000-8000-000000000001";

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
  removed_at: null,
};
const CONTRIBUTOR: MembershipRow = {
  user_id: CONTRIBUTOR_ID,
  project_id: PROJECT_ID,
  role: "contributor",
  removed_at: null,
};

type RpcResult = { data: unknown; error: { message: string } | null };

type FakeOptions = {
  user?: { id: string } | null;
  // The membership rows the database returns to this user.
  memberships?: MembershipRow[];
  // What each database function returns.
  removeResult?: RpcResult;
  replaceResult?: RpcResult;
};

function fakeSupabase({
  user = { id: OVERSEER_ID },
  memberships = [OVERSEER, CONTRIBUTOR],
  removeResult = { data: true, error: null },
  replaceResult = { data: "NEWCO-DE234", error: null },
}: FakeOptions = {}) {
  const membershipsQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockResolvedValue({ data: memberships, error: null }),
  };
  const rpc = vi.fn((name: string) =>
    Promise.resolve(name === "remove_member" ? removeResult : replaceResult),
  );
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

function form(replaceCode: boolean) {
  const data = new FormData();
  if (replaceCode) data.set("replace_code", "on");
  return data;
}

const replace = (projectId = PROJECT_ID) => replaceInviteCode(projectId);

const remove = (
  { replaceCode = false } = {},
  projectId = PROJECT_ID,
  contributorId = CONTRIBUTOR_ID,
) =>
  removeMember(
    projectId,
    contributorId,
    initialMemberActionState,
    form(replaceCode),
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("replaceInviteCode", () => {
  test("nobody signed in: an error, and nothing is read or changed", async () => {
    const { rpc, membershipsQuery } = fakeSupabase({ user: null });

    const state = await replace();

    expect(state).toEqual({
      status: "error",
      message: "Sign in to replace the invite code.",
    });
    expect(membershipsQuery.select).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("looks up the membership of the session's user", async () => {
    const { membershipsQuery } = fakeSupabase();

    await replace();

    expect(membershipsQuery.eq).toHaveBeenCalledWith("project_id", PROJECT_ID);
    expect(membershipsQuery.in).toHaveBeenCalledWith("user_id", [OVERSEER_ID]);
  });

  test("the overseer replaces the code, and the page is refreshed", async () => {
    const { rpc } = fakeSupabase();

    const state = await replace();

    expect(rpc).toHaveBeenCalledWith("replace_invite_code", {
      p_project_id: PROJECT_ID,
    });
    expect(refresh).toHaveBeenCalled();
    expect(state).toEqual({
      status: "done",
      message: "The invite code was replaced. The old code no longer works.",
    });
  });

  test("a contributor is refused before the database is asked", async () => {
    const { rpc } = fakeSupabase({
      user: { id: CONTRIBUTOR_ID },
      memberships: [CONTRIBUTOR],
    });

    const state = await replace();

    expect(state).toEqual({
      status: "error",
      message: "Only the project's overseer can replace the invite code.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a user with no membership is refused", async () => {
    const { rpc } = fakeSupabase({ user: { id: "stranger" }, memberships: [] });

    const state = await replace();

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a missing project is refused without a query", async () => {
    const { rpc, membershipsQuery } = fakeSupabase();

    const state = await replace("");

    expect(state.status).toBe("error");
    expect(membershipsQuery.select).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  test.each([
    ["the database refuses", { data: null, error: null }],
    ["the database fails", { data: null, error: { message: "boom" } }],
  ])("%s: an error, and no refresh", async (_label, replaceResult) => {
    fakeSupabase({ replaceResult });

    const state = await replace();

    expect(state).toEqual({
      status: "error",
      message: "The invite code could not be replaced. Try again.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  test("the new code never reaches the server log", async () => {
    fakeSupabase({ replaceResult: { data: 42, error: null } });

    await replace();

    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
      "NEWCO",
    );
  });
});

describe("removeMember: who may remove whom", () => {
  test("nobody signed in: an error, and nothing is read or changed", async () => {
    const { rpc, membershipsQuery } = fakeSupabase({ user: null });

    const state = await remove();

    expect(state).toEqual({
      status: "error",
      message: "Sign in to remove a contributor.",
    });
    expect(membershipsQuery.select).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("looks up the memberships of the session's user and the contributor", async () => {
    const { membershipsQuery } = fakeSupabase();

    await remove();

    expect(membershipsQuery.select).toHaveBeenCalledWith(
      "user_id, project_id, role, removed_at",
    );
    expect(membershipsQuery.in).toHaveBeenCalledWith("user_id", [
      OVERSEER_ID,
      CONTRIBUTOR_ID,
    ]);
  });

  test("a contributor is refused before the database is asked", async () => {
    const other = { ...CONTRIBUTOR, user_id: OTHER_CONTRIBUTOR_ID };
    const { rpc } = fakeSupabase({
      user: { id: CONTRIBUTOR_ID },
      memberships: [CONTRIBUTOR, other],
    });

    const state = await remove({}, PROJECT_ID, OTHER_CONTRIBUTOR_ID);

    expect(state).toEqual({
      status: "error",
      message: "Only the project's overseer can remove a contributor.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("the overseer cannot remove themselves", async () => {
    const { rpc } = fakeSupabase({ memberships: [OVERSEER] });

    const state = await remove({}, PROJECT_ID, OVERSEER_ID);

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("a contributor who is already removed is refused", async () => {
    const { rpc } = fakeSupabase({
      memberships: [
        OVERSEER,
        { ...CONTRIBUTOR, removed_at: "2026-12-07T10:00:00Z" },
      ],
    });

    const state = await remove();

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("someone not in the project is refused", async () => {
    const { rpc } = fakeSupabase({ memberships: [OVERSEER] });

    const state = await remove();

    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("removeMember: the change", () => {
  test("the overseer removes a contributor and keeps the code", async () => {
    const { rpc } = fakeSupabase();

    const state = await remove();

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("remove_member", {
      p_project_id: PROJECT_ID,
      p_user_id: CONTRIBUTOR_ID,
    });
    expect(refresh).toHaveBeenCalled();
    expect(state).toEqual({
      status: "done",
      message: "The contributor was removed.",
    });
  });

  test("with the box checked, the code is replaced too", async () => {
    const { rpc } = fakeSupabase();

    const state = await remove({ replaceCode: true });

    expect(rpc).toHaveBeenNthCalledWith(1, "remove_member", {
      p_project_id: PROJECT_ID,
      p_user_id: CONTRIBUTOR_ID,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, "replace_invite_code", {
      p_project_id: PROJECT_ID,
    });
    expect(state).toEqual({
      status: "done",
      message: "The contributor was removed and the invite code was replaced.",
    });
  });

  test("when the removal is refused, the code is not replaced", async () => {
    const { rpc } = fakeSupabase({
      removeResult: { data: false, error: null },
    });

    const state = await remove({ replaceCode: true });

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
    expect(state).toEqual({
      status: "error",
      message: "The contributor could not be removed. Try again.",
    });
  });

  test("when the removal fails, an error", async () => {
    fakeSupabase({
      removeResult: { data: null, error: { message: "boom" } },
    });

    const state = await remove();

    expect(state.status).toBe("error");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("removed, but the code could not be replaced: says so", async () => {
    fakeSupabase({ replaceResult: { data: null, error: { message: "boom" } } });

    const state = await remove({ replaceCode: true });

    expect(refresh).toHaveBeenCalled();
    expect(state).toEqual({
      status: "error",
      message:
        "The contributor was removed, but the invite code could not be replaced. Replace it under Invite code.",
    });
  });
});

// The project and contributor ids are bound by the page, so they come from
// the browser and are checked on the server before the database is asked.
describe("the ids are validated on the server", () => {
  const BAD_IDS = [
    "",
    "project-id",
    "10000000-0000-4000-8000-00000000000x",
    "' or 1=1 --",
  ];

  test.each(BAD_IDS)(
    "replaceInviteCode refuses the project id %j without a query",
    async (badId) => {
      const { rpc, membershipsQuery } = fakeSupabase();

      const state = await replace(badId);

      expect(state).toEqual({
        status: "error",
        message: "Only the project's overseer can replace the invite code.",
      });
      expect(membershipsQuery.select).not.toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  test.each(BAD_IDS)(
    "removeMember refuses the project id %j without a query",
    async (badId) => {
      const { rpc, membershipsQuery } = fakeSupabase();

      const state = await remove({}, badId, CONTRIBUTOR_ID);

      expect(state).toEqual({
        status: "error",
        message: "Only the project's overseer can remove a contributor.",
      });
      expect(membershipsQuery.select).not.toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  test.each(BAD_IDS)(
    "removeMember refuses the contributor id %j without a query",
    async (badId) => {
      const { rpc, membershipsQuery } = fakeSupabase();

      const state = await remove({}, PROJECT_ID, badId);

      expect(state.status).toBe("error");
      expect(membershipsQuery.select).not.toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );
});

// A page opened before the contributor was removed still shows Remove. The
// answer says what happened, and the page is refreshed to show it.
describe("removeMember: a contributor removed meanwhile", () => {
  test.each([
    [
      "already removed",
      [OVERSEER, { ...CONTRIBUTOR, removed_at: "2026-12-07T10:00:00Z" }],
    ],
    ["no longer listed", [OVERSEER]],
  ])(
    "%s: says they are no longer in the project, and refreshes",
    async (_label, memberships) => {
      const { rpc } = fakeSupabase({ memberships });

      const state = await remove({ replaceCode: true });

      expect(state).toEqual({
        status: "error",
        message: "This contributor is no longer in the project.",
      });
      expect(refresh).toHaveBeenCalled();
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  test("a contributor caller still gets the overseer-only answer", async () => {
    const { rpc } = fakeSupabase({
      user: { id: OTHER_CONTRIBUTOR_ID },
      memberships: [
        { ...CONTRIBUTOR, user_id: OTHER_CONTRIBUTOR_ID },
        { ...CONTRIBUTOR, removed_at: "2026-12-07T10:00:00Z" },
      ],
    });

    const state = await remove();

    expect(state).toEqual({
      status: "error",
      message: "Only the project's overseer can remove a contributor.",
    });
    expect(refresh).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});

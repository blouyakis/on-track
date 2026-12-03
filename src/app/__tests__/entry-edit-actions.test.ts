import { beforeEach, describe, expect, test, vi } from "vitest";
import { refresh } from "next/cache";
import { deleteEntry, updateEntry } from "@/app/actions";
import {
  initialEntryDeleteState,
  initialEntryFormState,
} from "@/app/entry-form-state";
import { createClient } from "@/utils/supabase/server";

// The database layer is mocked at the boundary: the actions only ever see
// this fake Supabase client.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

const USER_ID = "user-from-session";
const PROJECT_ID = "project-id";
const ENTRY_ID = "entry-id";

type EntryRef = { id: string; project_id: string; author_id: string };

type FakeOptions = {
  user?: { id: string } | null;
  // The entry as the database returns it to this user, or null when Row
  // Level Security hides it or it does not exist.
  entry?: EntryRef | null;
  membership?: { project_id: string; role: string } | null;
  // The rows the update or delete reports as changed.
  changedRows?: { id: string }[];
  writeError?: { message: string } | null;
};

function fakeSupabase({
  user = { id: USER_ID },
  entry = { id: ENTRY_ID, project_id: PROJECT_ID, author_id: USER_ID },
  membership = { project_id: PROJECT_ID, role: "contributor" },
  changedRows = [{ id: ENTRY_ID }],
  writeError = null,
}: FakeOptions = {}) {
  const membershipQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: membership, error: null }),
  };

  // update(...) and delete() each start a chain that ends in select("id").
  const writeChain = () => {
    const chain = {
      eq: vi.fn(() => chain),
      select: vi.fn().mockResolvedValue({
        data: writeError ? null : changedRows,
        error: writeError,
      }),
    };
    return chain;
  };
  const updateChain = writeChain();
  const deleteChain = writeChain();

  const entriesTable = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: entry, error: null }),
    update: vi.fn<(row: Record<string, unknown>) => typeof updateChain>(
      () => updateChain,
    ),
    delete: vi.fn(() => deleteChain),
  };

  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    },
    from: vi.fn((table: string) =>
      table === "memberships" ? membershipQuery : entriesTable,
    ),
  };
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return { entriesTable, membershipQuery, updateChain, deleteChain };
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const meetingEdit = {
  date: "2026-11-14",
  hours: "1",
  type: "meeting",
  details: "Weekly sync, notes added.",
  link: "https://example.com/notes",
  attendees: "Bobbi, Ziye",
  decisions: "Use Supabase Auth.",
  action_items: "Bobbi: write the seed.",
};

const workEdit = {
  date: "2026-11-14",
  hours: "2",
  type: "work",
  details: "Wrote the migration and its test.",
  link: "",
};

describe("updateEntry, the author editing their own entry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("saves the new values, including the meeting fields", async () => {
    const { entriesTable, updateChain } = fakeSupabase();

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(meetingEdit),
    );

    expect(state.status).toBe("success");
    expect(entriesTable.update).toHaveBeenCalledTimes(1);
    expect(entriesTable.update).toHaveBeenCalledWith({
      entry_date: "2026-11-14",
      hours: 1,
      type: "meeting",
      details: "Weekly sync, notes added.",
      link: "https://example.com/notes",
      attendees: "Bobbi, Ziye",
      decisions: "Use Supabase Auth.",
      action_items: "Bobbi: write the seed.",
    });
    expect(updateChain.eq).toHaveBeenCalledWith("id", ENTRY_ID);
    expect(refresh).toHaveBeenCalled();
  });

  test("clears the meeting fields when the type is no longer a meeting", async () => {
    const { entriesTable } = fakeSupabase();

    await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form({
        ...workEdit,
        attendees: "Bobbi",
        decisions: "x",
        action_items: "y",
      }),
    );

    expect(entriesTable.update).toHaveBeenCalledWith({
      entry_date: "2026-11-14",
      hours: 2,
      type: "work",
      details: "Wrote the migration and its test.",
      link: null,
      attendees: null,
      decisions: null,
      action_items: null,
    });
  });

  test("never sends the project or the author, whatever the form holds", async () => {
    const { entriesTable } = fakeSupabase();

    await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form({ ...workEdit, project_id: "elsewhere", author_id: "someone" }),
    );

    const saved: Record<string, unknown> = entriesTable.update.mock.calls[0][0];
    expect(saved).not.toHaveProperty("project_id");
    expect(saved).not.toHaveProperty("author_id");
  });

  test("returns the field errors, keeps what was typed and saves nothing for invalid input", async () => {
    const { entriesTable } = fakeSupabase();

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form({ ...workEdit, hours: "25", details: "  " }),
    );

    expect(state.status).toBe("error");
    expect(state.fieldErrors).toEqual({
      hours: "Hours cannot be more than 24.",
      details: "Details are required.",
    });
    expect(state.values).toMatchObject({ hours: "25" });
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("returns an error and saves nothing when nobody is signed in", async () => {
    const { entriesTable } = fakeSupabase({ user: null });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.status).toBe("error");
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("returns a generic message when the database rejects the change", async () => {
    fakeSupabase({
      writeError: {
        message: 'violates check constraint "entries_hours_check"',
      },
    });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.status).toBe("error");
    expect(state.message).toBeTruthy();
    expect(state.message).not.toContain("constraint");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("returns an error when the database changed no row", async () => {
    fakeSupabase({ changedRows: [] });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.status).toBe("error");
    expect(refresh).not.toHaveBeenCalled();
  });
});

// Who may change an entry is decided on the server, from the entry as the
// database returns it and the user's membership in that entry's project.
describe("updateEntry, only the author may edit", () => {
  const TEAMMATE_ID = "a-teammate";
  const REFUSED = "This entry does not exist, or you cannot change it.";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("refuses another contributor's entry and saves nothing", async () => {
    const { entriesTable } = fakeSupabase({
      entry: { id: ENTRY_ID, project_id: PROJECT_ID, author_id: TEAMMATE_ID },
    });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.status).toBe("error");
    expect(state.message).toBe(REFUSED);
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("refuses the overseer, who can read the entry but not edit it", async () => {
    const { entriesTable } = fakeSupabase({
      entry: { id: ENTRY_ID, project_id: PROJECT_ID, author_id: TEAMMATE_ID },
      membership: { project_id: PROJECT_ID, role: "overseer" },
    });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("refuses a user with no membership in the entry's project", async () => {
    const { entriesTable } = fakeSupabase({ membership: null });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("gives the same answer for an entry that does not exist or is hidden", async () => {
    const { entriesTable } = fakeSupabase({ entry: null });

    const state = await updateEntry(
      ENTRY_ID,
      initialEntryFormState,
      form(workEdit),
    );

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.update).not.toHaveBeenCalled();
  });

  test("looks up the entry by id and the membership in that entry's project", async () => {
    const { entriesTable, membershipQuery } = fakeSupabase();

    await updateEntry(ENTRY_ID, initialEntryFormState, form(workEdit));

    expect(entriesTable.eq).toHaveBeenCalledWith("id", ENTRY_ID);
    expect(membershipQuery.eq).toHaveBeenCalledWith("user_id", USER_ID);
    expect(membershipQuery.eq).toHaveBeenCalledWith("project_id", PROJECT_ID);
  });

  test("limits the update to the signed-in author's row", async () => {
    const { updateChain } = fakeSupabase();

    await updateEntry(ENTRY_ID, initialEntryFormState, form(workEdit));

    expect(updateChain.eq).toHaveBeenCalledWith("id", ENTRY_ID);
    expect(updateChain.eq).toHaveBeenCalledWith("author_id", USER_ID);
  });
});

describe("deleteEntry, the author deleting their own entry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("deletes the entry and refreshes the log", async () => {
    const { entriesTable, deleteChain } = fakeSupabase();

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.status).toBe("success");
    expect(entriesTable.delete).toHaveBeenCalledTimes(1);
    expect(deleteChain.eq).toHaveBeenCalledWith("id", ENTRY_ID);
    expect(refresh).toHaveBeenCalled();
  });

  test("returns an error and deletes nothing when nobody is signed in", async () => {
    const { entriesTable } = fakeSupabase({ user: null });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.status).toBe("error");
    expect(entriesTable.delete).not.toHaveBeenCalled();
  });

  test("returns a generic message when the database fails", async () => {
    fakeSupabase({ writeError: { message: "permission denied for table" } });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.status).toBe("error");
    expect(state.message).toBeTruthy();
    expect(state.message).not.toContain("permission");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("returns an error when the database deleted no row", async () => {
    fakeSupabase({ changedRows: [] });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.status).toBe("error");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("deleteEntry, only the author may delete", () => {
  const TEAMMATE_ID = "a-teammate";
  const REFUSED = "This entry does not exist, or you cannot change it.";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("refuses another contributor's entry and deletes nothing", async () => {
    const { entriesTable } = fakeSupabase({
      entry: { id: ENTRY_ID, project_id: PROJECT_ID, author_id: TEAMMATE_ID },
    });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.status).toBe("error");
    expect(state.message).toBe(REFUSED);
    expect(entriesTable.delete).not.toHaveBeenCalled();
  });

  test("refuses the overseer and deletes nothing", async () => {
    const { entriesTable } = fakeSupabase({
      entry: { id: ENTRY_ID, project_id: PROJECT_ID, author_id: TEAMMATE_ID },
      membership: { project_id: PROJECT_ID, role: "overseer" },
    });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.delete).not.toHaveBeenCalled();
  });

  test("refuses a user with no membership in the entry's project", async () => {
    const { entriesTable } = fakeSupabase({ membership: null });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.delete).not.toHaveBeenCalled();
  });

  test("gives the same answer for an entry that does not exist or is hidden", async () => {
    const { entriesTable } = fakeSupabase({ entry: null });

    const state = await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(state.message).toBe(REFUSED);
    expect(entriesTable.delete).not.toHaveBeenCalled();
  });

  test("limits the delete to the signed-in author's row", async () => {
    const { deleteChain } = fakeSupabase();

    await deleteEntry(ENTRY_ID, initialEntryDeleteState);

    expect(deleteChain.eq).toHaveBeenCalledWith("id", ENTRY_ID);
    expect(deleteChain.eq).toHaveBeenCalledWith("author_id", USER_ID);
  });
});

import { describe, expect, test } from "vitest";
import { filterEntries } from "@/lib/entry-filters";
import { sortNewestFirst } from "@/lib/sort-entries";

const CARL = "carl-id";
const CARA = "cara-id";

// Newest first, as the project log passes them in.
const ENTRIES = [
  {
    id: "e5",
    author_id: CARA,
    type: "sprint_planning",
    entry_date: "2026-11-20",
  },
  { id: "e4", author_id: CARL, type: "meeting", entry_date: "2026-11-15" },
  { id: "e3", author_id: CARA, type: "work", entry_date: "2026-11-10" },
  { id: "e2", author_id: CARL, type: "planning", entry_date: "2026-11-05" },
  { id: "e1", author_id: CARL, type: "work", entry_date: "2026-11-01" },
];

function ids(entries: readonly { id: string }[]): string[] {
  return entries.map((entry) => entry.id);
}

describe("filterEntries", () => {
  test("returns every entry when no filter is set", () => {
    expect(ids(filterEntries(ENTRIES, {}))).toEqual([
      "e5",
      "e4",
      "e3",
      "e2",
      "e1",
    ]);
  });

  test("filters by contributor", () => {
    expect(ids(filterEntries(ENTRIES, { contributorId: CARA }))).toEqual([
      "e5",
      "e3",
    ]);
  });

  test("filters by type", () => {
    expect(ids(filterEntries(ENTRIES, { type: "work" }))).toEqual(["e3", "e1"]);
  });

  // Each of the eleven types is its own type: Planning is not Sprint planning.
  test("matches the type exactly, not a type with a similar name", () => {
    expect(ids(filterEntries(ENTRIES, { type: "planning" }))).toEqual(["e2"]);
  });

  test("keeps entries on or after the start date", () => {
    expect(ids(filterEntries(ENTRIES, { from: "2026-11-10" }))).toEqual([
      "e5",
      "e4",
      "e3",
    ]);
  });

  test("keeps entries on or before the end date", () => {
    expect(ids(filterEntries(ENTRIES, { to: "2026-11-10" }))).toEqual([
      "e3",
      "e2",
      "e1",
    ]);
  });

  test("filters by a date range that includes both of its ends", () => {
    expect(
      ids(filterEntries(ENTRIES, { from: "2026-11-05", to: "2026-11-15" })),
    ).toEqual(["e4", "e3", "e2"]);
  });

  test("keeps one day's entries when the range starts and ends on it", () => {
    expect(
      ids(filterEntries(ENTRIES, { from: "2026-11-10", to: "2026-11-10" })),
    ).toEqual(["e3"]);
  });

  test("keeps only entries that match every filter that is set", () => {
    expect(
      ids(
        filterEntries(ENTRIES, {
          contributorId: CARL,
          type: "work",
          from: "2026-11-01",
          to: "2026-11-30",
        }),
      ),
    ).toEqual(["e1"]);
  });

  test("returns no entries when nothing matches", () => {
    expect(
      filterEntries(ENTRIES, { contributorId: "someone-else-id" }),
    ).toEqual([]);
  });

  test("returns the caller's own entry objects, with all their fields", () => {
    const [first] = filterEntries(ENTRIES, { type: "meeting" });

    expect(first).toBe(ENTRIES[1]);
  });

  test("leaves the list it was given unchanged", () => {
    const before = [...ENTRIES];

    filterEntries(ENTRIES, { type: "work" });

    expect(ENTRIES).toEqual(before);
  });
});

// The log is sorted newest first before it is filtered. Filtering keeps the
// order it was given, so the filtered log is newest first too.
describe("filterEntries, on a log sorted newest first", () => {
  const LOGGED = [
    { id: "old", entry_date: "2026-11-01", created_at: "2026-11-01T09:00:00Z" },
    { id: "new", entry_date: "2026-11-20", created_at: "2026-11-20T09:00:00Z" },
    {
      id: "mid-early",
      entry_date: "2026-11-10",
      created_at: "2026-11-10T09:00:00Z",
    },
    {
      id: "mid-late",
      entry_date: "2026-11-10",
      created_at: "2026-11-10T17:00:00Z",
    },
    {
      id: "other-type",
      entry_date: "2026-11-15",
      created_at: "2026-11-15T09:00:00Z",
      type: "admin",
    },
  ].map((entry) => ({ author_id: CARL, type: "work", ...entry }));

  test("stays newest first with a filter applied", () => {
    const filtered = filterEntries(sortNewestFirst(LOGGED), { type: "work" });

    expect(ids(filtered)).toEqual(["new", "mid-late", "mid-early", "old"]);
  });

  test("stays newest first with every filter applied", () => {
    const filtered = filterEntries(sortNewestFirst(LOGGED), {
      contributorId: CARL,
      type: "work",
      from: "2026-11-05",
      to: "2026-11-30",
    });

    expect(ids(filtered)).toEqual(["new", "mid-late", "mid-early"]);
  });
});

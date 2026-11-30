import { describe, expect, test } from "vitest";
import { filterEntries, parseEntryFilters } from "@/lib/entry-filters";
import { ENTRY_TYPES } from "@/lib/entry-types";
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

// The filters arrive in the URL, so anyone can type anything there. The
// server parses them with this before using them.
describe("parseEntryFilters", () => {
  const OPTIONS = { contributorIds: [CARL, CARA] };

  test("sets no filter when the URL has none", () => {
    expect(parseEntryFilters({}, OPTIONS)).toEqual({
      filters: {},
      errors: [],
      values: { contributor: "", type: "", from: "", to: "" },
    });
  });

  test("reads the contributor, type and date range", () => {
    const { filters, errors } = parseEntryFilters(
      {
        contributor: CARA,
        type: "sprint_planning",
        from: "2026-11-01",
        to: "2026-11-30",
      },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({
      contributorId: CARA,
      type: "sprint_planning",
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  // A form submitted with nothing chosen sends every field as "".
  test("treats an empty value as a filter that is not set", () => {
    const { filters, errors } = parseEntryFilters(
      { contributor: "", type: "", from: "", to: "   " },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({});
    expect(Object.keys(filters)).toEqual([]);
  });

  test("ignores spaces around a value", () => {
    const { filters, errors } = parseEntryFilters(
      { type: " work ", from: " 2026-11-01 " },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({ type: "work", from: "2026-11-01" });
  });

  test("uses the first value when a parameter is repeated", () => {
    const { filters, errors } = parseEntryFilters(
      { type: ["meeting", "work"] },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({ type: "meeting" });
  });

  test("ignores parameters that are not filters", () => {
    const { filters, errors } = parseEntryFilters(
      { role: "overseer", projectId: "another-project" },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({});
  });

  test.each(ENTRY_TYPES)("accepts the type %s", (type) => {
    expect(parseEntryFilters({ type }, OPTIONS).filters).toEqual({ type });
  });

  test.each(["Work", "meetings", "task", "<script>alert(1)</script>"])(
    "rejects %s, which is not one of the listed types",
    (type) => {
      const { filters, errors } = parseEntryFilters({ type }, OPTIONS);

      expect(filters).toEqual({});
      expect(errors).toEqual([
        { field: "type", message: "Choose a type from the list." },
      ]);
    },
  );

  test("rejects a contributor who is not one of the project's contributors", () => {
    const { filters, errors } = parseEntryFilters(
      { contributor: "someone-else-id" },
      OPTIONS,
    );

    expect(filters).toEqual({});
    expect(errors).toEqual([
      { field: "contributor", message: "Choose a contributor from the list." },
    ]);
  });

  test.each([
    "11/20/2026",
    "2026-11-5",
    "2026-13-01",
    "2026-02-30",
    "2026-02-29",
    "2026-11-20T00:00:00Z",
    "yesterday",
  ])("rejects %s as a start date", (from) => {
    const { filters, errors } = parseEntryFilters({ from }, OPTIONS);

    expect(filters).toEqual({});
    expect(errors).toEqual([{ field: "from", message: "Enter a valid date." }]);
  });

  test("rejects an end date that is not a real date", () => {
    const { filters, errors } = parseEntryFilters(
      { to: "2026-04-31" },
      OPTIONS,
    );

    expect(filters).toEqual({});
    expect(errors).toEqual([{ field: "to", message: "Enter a valid date." }]);
  });

  test("accepts a leap day in a leap year", () => {
    const { filters, errors } = parseEntryFilters(
      { from: "2028-02-29" },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({ from: "2028-02-29" });
  });

  test("accepts a range that starts and ends on the same day", () => {
    const { filters, errors } = parseEntryFilters(
      { from: "2026-11-10", to: "2026-11-10" },
      OPTIONS,
    );

    expect(errors).toEqual([]);
    expect(filters).toEqual({ from: "2026-11-10", to: "2026-11-10" });
  });

  test("applies neither date when the range starts after it ends", () => {
    const { filters, errors } = parseEntryFilters(
      { type: "work", from: "2026-11-20", to: "2026-11-10" },
      OPTIONS,
    );

    expect(filters).toEqual({ type: "work" });
    expect(errors).toEqual([
      {
        field: "from",
        message: "The start date must be on or before the end date.",
      },
    ]);
  });

  test("still applies the valid filters when another one is rejected", () => {
    const { filters, errors } = parseEntryFilters(
      { contributor: CARL, type: "task", to: "2026-11-30" },
      OPTIONS,
    );

    expect(filters).toEqual({ contributorId: CARL, to: "2026-11-30" });
    expect(errors).toEqual([
      { field: "type", message: "Choose a type from the list." },
    ]);
  });

  test("lists the errors in the order of the form", () => {
    const { filters, errors } = parseEntryFilters(
      { to: "soon", from: "later", type: "task", contributor: "nobody" },
      OPTIONS,
    );

    expect(filters).toEqual({});
    expect(errors.map((error) => error.field)).toEqual([
      "contributor",
      "type",
      "from",
      "to",
    ]);
  });

  // The form shows these again, so a rejected value can be corrected.
  test("returns what was sent for each field, trimmed", () => {
    const { values } = parseEntryFilters(
      {
        contributor: CARL,
        type: ["task", "work"],
        from: " 2026-11-20 ",
        to: "2026-11-10",
      },
      OPTIONS,
    );

    expect(values).toEqual({
      contributor: CARL,
      type: "task",
      from: "2026-11-20",
      to: "2026-11-10",
    });
  });
});

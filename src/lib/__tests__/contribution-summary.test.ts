import { describe, expect, test } from "vitest";
import {
  contributorHours,
  summarizeContributions,
  type SummaryEntry,
  type SummaryMember,
} from "@/lib/contribution-summary";
import { ENTRY_TYPES, type EntryType } from "@/lib/entry-types";

const member = (
  userId: string,
  plannedHours: number | null = null,
): SummaryMember => ({ userId, plannedHours });

const entry = (
  authorId: string,
  entryDate: string,
  hours: number,
  type: EntryType = "work",
): SummaryEntry => ({ authorId, entryDate, hours, type });

const loggedHoursOf = (
  summary: ReturnType<typeof summarizeContributions>,
): Record<string, number> =>
  Object.fromEntries(
    summary.contributors.map((c) => [c.userId, c.loggedHours]),
  );

describe("summarizeContributions: logged hours", () => {
  test("sums each contributor's own entry hours", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben")],
      [
        entry("ana", "2026-11-10", 2),
        entry("ben", "2026-11-11", 1.5),
        entry("ana", "2026-11-12", 3.25),
      ],
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 5.25, ben: 1.5 });
    expect(summary.totalLoggedHours).toBe(6.75);
  });

  test("counts entries on both the from and to dates (inclusive bounds)", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [entry("ana", "2026-11-01", 1), entry("ana", "2026-11-30", 2)],
      { from: "2026-11-01", to: "2026-11-30" },
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 3 });
  });

  test("excludes entries before from and after to", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [
        entry("ana", "2026-10-31", 4),
        entry("ana", "2026-11-15", 1),
        entry("ana", "2026-12-01", 8),
      ],
      { from: "2026-11-01", to: "2026-11-30" },
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 1 });
    expect(summary.totalLoggedHours).toBe(1);
  });

  test("treats a missing from or to as unbounded on that side", () => {
    const entries = [
      entry("ana", "2020-01-01", 1),
      entry("ana", "2026-11-15", 2),
      entry("ana", "2030-12-31", 4),
    ];

    expect(
      loggedHoursOf(
        summarizeContributions([member("ana")], entries, { to: "2026-11-15" }),
      ),
    ).toEqual({ ana: 3 });
    expect(
      loggedHoursOf(
        summarizeContributions([member("ana")], entries, {
          from: "2026-11-15",
        }),
      ),
    ).toEqual({ ana: 6 });
    expect(
      loggedHoursOf(summarizeContributions([member("ana")], entries)),
    ).toEqual({ ana: 7 });
  });

  test("matches nothing when from is after to", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [entry("ana", "2026-11-15", 2)],
      { from: "2026-11-20", to: "2026-11-10" },
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 0 });
    expect(summary.totalLoggedHours).toBe(0);
  });

  test("ignores entries whose author is not a listed contributor, in rows and in the total", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [entry("ana", "2026-11-10", 2), entry("former", "2026-11-10", 5)],
    );

    expect(summary.contributors.map((c) => c.userId)).toEqual(["ana"]);
    expect(summary.totalLoggedHours).toBe(2);
  });

  test("adds decimal hours exactly (0.1 + 0.2 is 0.3)", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [entry("ana", "2026-11-10", 0.1), entry("ana", "2026-11-11", 0.2)],
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 0.3 });
    expect(summary.totalLoggedHours).toBe(0.3);
  });

  test("lists a contributor given twice only once and counts their hours once", () => {
    const summary = summarizeContributions(
      [member("ana", 5), member("ben"), member("ana", 9)],
      [entry("ana", "2026-11-10", 2), entry("ben", "2026-11-10", 2)],
    );

    expect(summary.contributors.map((c) => c.userId)).toEqual(["ana", "ben"]);
    expect(summary.contributors[0]).toMatchObject({
      plannedHours: 5,
      loggedHours: 2,
      sharePercent: 50,
    });
    expect(summary.totalLoggedHours).toBe(4);
  });

  test("lists contributors in the order they were given", () => {
    const summary = summarizeContributions(
      [member("cy"), member("ana"), member("ben")],
      [],
    );

    expect(summary.contributors.map((c) => c.userId)).toEqual([
      "cy",
      "ana",
      "ben",
    ]);
  });
});

const sharesOf = (
  summary: ReturnType<typeof summarizeContributions>,
): number[] => summary.contributors.map((c) => c.sharePercent);

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);

describe("summarizeContributions: shares of total hours", () => {
  test("gives each contributor their share of the total in whole percents", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben")],
      [entry("ana", "2026-11-10", 3), entry("ben", "2026-11-10", 1)],
    );

    expect(sharesOf(summary)).toEqual([75, 25]);
  });

  test("rounds so the shares add up to exactly 100, breaking ties by input order", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben"), member("cy")],
      [
        entry("ana", "2026-11-10", 1),
        entry("ben", "2026-11-10", 1),
        entry("cy", "2026-11-10", 1),
      ],
    );

    expect(sharesOf(summary)).toEqual([34, 33, 33]);
  });

  test("gives the leftover points to the largest remainders", () => {
    // Exact shares: 1/7 = 14.29, 2/7 = 28.57, 4/7 = 57.14 -> floors 14, 28, 57
    // (99); the largest remainder (0.57, ben) gets the extra point.
    const summary = summarizeContributions(
      [member("ana"), member("ben"), member("cy")],
      [
        entry("ana", "2026-11-10", 1),
        entry("ben", "2026-11-10", 2),
        entry("cy", "2026-11-10", 4),
      ],
    );

    expect(sharesOf(summary)).toEqual([14, 29, 57]);
  });

  test("adds up to 100 across many uneven contributors", () => {
    const members = ["a", "b", "c", "d", "e", "f"].map((id) => member(id));
    const summary = summarizeContributions(members, [
      entry("a", "2026-11-10", 0.25),
      entry("b", "2026-11-10", 1.1),
      entry("c", "2026-11-10", 2.35),
      entry("d", "2026-11-10", 7),
      entry("e", "2026-11-10", 0.3),
    ]);

    expect(sum(sharesOf(summary))).toBe(100);
  });

  test("gives a single contributor with hours 100%", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [entry("ana", "2026-11-10", 2)],
    );

    expect(sharesOf(summary)).toEqual([100]);
  });

  test("shows 0% for everyone when no hours are logged", () => {
    const summary = summarizeContributions([member("ana"), member("ben")], []);

    expect(sharesOf(summary)).toEqual([0, 0]);
  });

  test("shows 0% for everyone when every entry is outside the date range", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben")],
      [entry("ana", "2026-10-01", 5)],
      { from: "2026-11-01" },
    );

    expect(sharesOf(summary)).toEqual([0, 0]);
  });
});

describe("summarizeContributions: planned minus logged", () => {
  test("reports planned hours and planned minus logged per contributor", () => {
    const summary = summarizeContributions(
      [member("ana", 10), member("ben", 4)],
      [entry("ana", "2026-11-10", 6.5), entry("ben", "2026-11-10", 5)],
    );

    expect(
      summary.contributors.map(({ userId, plannedHours, difference }) => ({
        userId,
        plannedHours,
        difference,
      })),
    ).toEqual([
      { userId: "ana", plannedHours: 10, difference: 3.5 },
      { userId: "ben", plannedHours: 4, difference: -1 },
    ]);
  });

  test("includes a contributor with planned hours and no entries", () => {
    const summary = summarizeContributions(
      [member("ana", 8), member("ben", 12)],
      [entry("ana", "2026-11-10", 2)],
    );

    expect(summary.contributors[1]).toMatchObject({
      userId: "ben",
      plannedHours: 12,
      loggedHours: 0,
      difference: 12,
    });
  });

  test("reports no difference when planned hours are not set", () => {
    const summary = summarizeContributions(
      [member("ana", null)],
      [entry("ana", "2026-11-10", 2)],
    );

    expect(summary.contributors[0]).toMatchObject({
      plannedHours: null,
      difference: null,
    });
  });

  test("subtracts decimal hours exactly", () => {
    const summary = summarizeContributions(
      [member("ana", 0.3)],
      [entry("ana", "2026-11-10", 0.1)],
    );

    expect(summary.contributors[0].difference).toBe(0.2);
  });
});

describe("summarizeContributions: entry counts by type", () => {
  test("counts each contributor's entries by type, with all eleven types present", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben")],
      [
        entry("ana", "2026-11-10", 1, "work"),
        entry("ana", "2026-11-11", 1, "work"),
        entry("ana", "2026-11-12", 1, "meeting"),
        entry("ben", "2026-11-12", 1, "retrospective"),
      ],
    );

    const zeros = Object.fromEntries(ENTRY_TYPES.map((t) => [t, 0]));
    expect(summary.contributors[0].countsByType).toEqual({
      ...zeros,
      work: 2,
      meeting: 1,
    });
    expect(summary.contributors[1].countsByType).toEqual({
      ...zeros,
      retrospective: 1,
    });
  });

  test("keeps similar types separate (meeting, standup and check-in are not merged)", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [
        entry("ana", "2026-11-10", 1, "meeting"),
        entry("ana", "2026-11-10", 1, "standup"),
        entry("ana", "2026-11-10", 1, "check_in"),
      ],
    );

    expect(summary.contributors[0].countsByType).toMatchObject({
      meeting: 1,
      standup: 1,
      check_in: 1,
    });
  });

  test("counts only entries inside the date range", () => {
    const summary = summarizeContributions(
      [member("ana")],
      [
        entry("ana", "2026-10-31", 1, "work"),
        entry("ana", "2026-11-05", 1, "work"),
      ],
      { from: "2026-11-01", to: "2026-11-30" },
    );

    expect(summary.contributors[0].countsByType.work).toBe(1);
  });

  test("reports all-zero counts for a contributor with no entries", () => {
    const summary = summarizeContributions([member("ana", 5)], []);

    expect(Object.keys(summary.contributors[0].countsByType)).toEqual([
      ...ENTRY_TYPES,
    ]);
    expect(Object.values(summary.contributors[0].countsByType)).toEqual(
      ENTRY_TYPES.map(() => 0),
    );
  });
});

describe("summarizeContributions: entries that break the entry rules", () => {
  test("ignores entries with zero, negative or non-numeric hours", () => {
    const summary = summarizeContributions(
      [member("ana"), member("ben")],
      [
        entry("ana", "2026-11-10", 2),
        entry("ben", "2026-11-10", 1),
        entry("ana", "2026-11-11", 0),
        entry("ben", "2026-11-11", -3),
        entry("ana", "2026-11-12", Number.NaN),
      ],
    );

    expect(loggedHoursOf(summary)).toEqual({ ana: 2, ben: 1 });
    expect(summary.contributors.map((c) => c.sharePercent)).toEqual([67, 33]);
    expect(summary.contributors[0].countsByType.work).toBe(1);
    expect(summary.contributors[1].countsByType.work).toBe(1);
  });

  test("ignores entries whose type is not one of the eleven types", () => {
    const unknownType = "task" as unknown as EntryType;
    const summary = summarizeContributions(
      [member("ana")],
      [
        entry("ana", "2026-11-10", 2),
        entry("ana", "2026-11-11", 1, unknownType),
      ],
    );

    expect(summary.totalLoggedHours).toBe(2);
    expect(summary.contributors[0].sharePercent).toBe(100);
    expect(Object.keys(summary.contributors[0].countsByType)).toEqual([
      ...ENTRY_TYPES,
    ]);
    expect(
      Object.values(summary.contributors[0].countsByType).every(
        Number.isFinite,
      ),
    ).toBe(true);
  });
});

// #137: the project digest compares all-time hours from rows that carry only
// an author and hours, so they are summed without dates or types. The
// numbers must be the dashboard's.
describe("contributorHours", () => {
  const hours = (authorId: string, h: number) => ({ authorId, hours: h });

  test("sums each contributor's hours and reports planned minus logged", () => {
    const rows = contributorHours(
      [member("ana", 10), member("ben", 2)],
      [hours("ana", 2), hours("ben", 1.5), hours("ana", 3.25)],
    );

    expect(rows).toEqual([
      { userId: "ana", plannedHours: 10, loggedHours: 5.25, difference: 4.75 },
      { userId: "ben", plannedHours: 2, loggedHours: 1.5, difference: 0.5 },
    ]);
  });

  test("ignores hours whose author is not a listed contributor", () => {
    const rows = contributorHours(
      [member("ana")],
      [hours("ana", 1), hours("olga", 5)],
    );

    expect(rows.map((r) => r.userId)).toEqual(["ana"]);
    expect(rows[0].loggedHours).toBe(1);
  });

  test("adds and subtracts decimal hours exactly", () => {
    const rows = contributorHours(
      [member("ana", 0.3)],
      [hours("ana", 0.1), hours("ana", 0.2)],
    );

    expect(rows[0].loggedHours).toBe(0.3);
    expect(rows[0].difference).toBe(0);
  });

  test("lists a contributor given twice only once, with their first plan", () => {
    const rows = contributorHours(
      [member("ana", 4), member("ana", 9)],
      [hours("ana", 1)],
    );

    expect(rows).toEqual([
      { userId: "ana", plannedHours: 4, loggedHours: 1, difference: 3 },
    ]);
  });

  test("lists contributors in the order given, with 0 for one who logged nothing", () => {
    const rows = contributorHours(
      [member("cy"), member("ana", 5), member("ben")],
      [hours("ana", 2)],
    );

    expect(rows.map((r) => [r.userId, r.loggedHours])).toEqual([
      ["cy", 0],
      ["ana", 2],
      ["ben", 0],
    ]);
    expect(rows[1].difference).toBe(3);
  });

  test("reports no difference when planned hours are not set", () => {
    const rows = contributorHours([member("ana")], [hours("ana", 2)]);

    expect(rows[0]).toMatchObject({ plannedHours: null, difference: null });
  });

  test("ignores zero, negative or non-numeric hours, like the dashboard", () => {
    const rows = contributorHours(
      [member("ana")],
      [hours("ana", 2), hours("ana", 0), hours("ana", -3), hours("ana", NaN)],
    );

    expect(rows[0].loggedHours).toBe(2);
  });
});

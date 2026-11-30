import { describe, expect, test } from "vitest";
import {
  summarizeContributions,
  type SummaryEntry,
  type SummaryMember,
} from "@/lib/contribution-summary";
import type { EntryType } from "@/lib/entry-types";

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

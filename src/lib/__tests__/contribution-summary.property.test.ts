// Property-based tests for "Contribution summary" in docs/PRD.md (#46).
// The example tests in contribution-summary.test.ts pin exact numbers; these
// check that the rules hold for any members, entries and date range.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  summarizeContributions,
  type DateRange,
  type SummaryEntry,
  type SummaryMember,
} from "@/lib/contribution-summary";
import { ENTRY_TYPES } from "@/lib/entry-types";

// A small pool of user ids, so entries often share an author and some
// authors are not in the members list (their entries must be ignored).
const userId = fc.constantFrom("u1", "u2", "u3", "u4", "u5", "u6");

// Days in one year, as YYYY-MM-DD.
const isoDate = fc
  .integer({ min: 0, max: 364 })
  .map((day) =>
    new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10),
  );

// Hours as stored: numeric(4, 2), more than 0 and at most 24.
const hundredths = fc.integer({ min: 1, max: 2400 });

const member: fc.Arbitrary<SummaryMember> = fc.record({
  userId,
  plannedHours: fc.option(
    hundredths.map((h) => h / 100),
    { nil: null },
  ),
});

// One membership per user, as the memberships primary key enforces.
const members = fc.uniqueArray(member, {
  selector: (m) => m.userId,
  maxLength: 6,
});

const entry: fc.Arbitrary<SummaryEntry> = fc.record({
  authorId: userId,
  entryDate: isoDate,
  hours: hundredths.map((h) => h / 100),
  type: fc.constantFrom(...ENTRY_TYPES),
});

const entries = fc.array(entry, { maxLength: 40 });

const range: fc.Arbitrary<DateRange> = fc.record(
  { from: isoDate, to: isoDate },
  { requiredKeys: [] },
);

function inRange(date: string, r: DateRange): boolean {
  return (
    (r.from === undefined || date >= r.from) &&
    (r.to === undefined || date <= r.to)
  );
}

describe("summarizeContributions properties", () => {
  test("shares add up to 100%, or are all 0% when no hours are logged", () => {
    fc.assert(
      fc.property(members, entries, range, (ms, es, r) => {
        const summary = summarizeContributions(ms, es, r);
        const shares = summary.contributors.map((c) => c.sharePercent);
        if (summary.totalLoggedHours === 0) {
          expect(shares.every((s) => s === 0)).toBe(true);
        } else {
          expect(shares.reduce((a, b) => a + b, 0)).toBe(100);
        }
        for (const share of shares) {
          expect(Number.isInteger(share)).toBe(true);
          expect(share).toBeGreaterThanOrEqual(0);
          expect(share).toBeLessThanOrEqual(100);
        }
      }),
    );
  });

  test("with no entries at all, every share is 0%", () => {
    fc.assert(
      fc.property(members, range, (ms, r) => {
        const summary = summarizeContributions(ms, [], r);
        expect(summary.totalLoggedHours).toBe(0);
        expect(summary.contributors.every((c) => c.sharePercent === 0)).toBe(
          true,
        );
      }),
    );
  });

  test("logged hours per contributor equal the sum of their entry hours in the range", () => {
    fc.assert(
      fc.property(members, entries, range, (ms, es, r) => {
        const summary = summarizeContributions(ms, es, r);
        expect(summary.contributors.map((c) => c.userId)).toEqual(
          ms.map((m) => m.userId),
        );
        for (const c of summary.contributors) {
          // Summed in whole hundredths, the way the hours are stored, so the
          // expected value has no floating-point drift of its own.
          const expected = es
            .filter((e) => e.authorId === c.userId && inRange(e.entryDate, r))
            .reduce((sum, e) => sum + Math.round(e.hours * 100), 0);
          expect(c.loggedHours).toBe(expected / 100);
        }
      }),
    );
  });

  test("the total equals the sum of the contributors' logged hours", () => {
    fc.assert(
      fc.property(members, entries, range, (ms, es, r) => {
        const summary = summarizeContributions(ms, es, r);
        const sum = summary.contributors.reduce(
          (total, c) => total + Math.round(c.loggedHours * 100),
          0,
        );
        expect(summary.totalLoggedHours).toBe(sum / 100);
      }),
    );
  });

  test("planned minus logged is reported per contributor", () => {
    fc.assert(
      fc.property(members, entries, range, (ms, es, r) => {
        const summary = summarizeContributions(ms, es, r);
        for (const c of summary.contributors) {
          if (c.plannedHours === null) {
            expect(c.difference).toBeNull();
          } else {
            const expected =
              Math.round(c.plannedHours * 100) -
              Math.round(c.loggedHours * 100);
            expect(c.difference).toBe(expected / 100);
          }
        }
      }),
    );
  });
});

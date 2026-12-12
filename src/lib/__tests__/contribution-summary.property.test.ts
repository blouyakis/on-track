// Property-based tests for "Contribution summary" in docs/PRD.md (#46).
// The example tests in contribution-summary.test.ts pin exact numbers; these
// check that the rules hold for any members, entries and date range.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  contributorHours,
  summarizeContributions,
  type DateRange,
  type SummaryEntry,
  type SummaryMember,
} from "@/lib/contribution-summary";
import { ENTRY_TYPES, type EntryType } from "@/lib/entry-types";
import { MAX_PLANNED_HOURS } from "@/lib/planned-hours";

// A small pool of user ids, so entries often share an author and some
// authors are not in the members list (their entries must be ignored).
const userId = fc.constantFrom("u1", "u2", "u3", "u4", "u5", "u6");

// Days in one year, as YYYY-MM-DD.
const isoDate = fc
  .integer({ min: 0, max: 364 })
  .map((day) =>
    new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10),
  );

// Entry hours as stored: numeric(4, 2), more than 0 and at most 24.
const entryHours = fc.integer({ min: 1, max: 2400 }).map((h) => h / 100);

// Planned hours as parsePlannedHours allows them: 0 to MAX_PLANNED_HOURS,
// at most two decimals (numeric(7, 2)), or unset.
const plannedHours = fc.option(
  fc.integer({ min: 0, max: MAX_PLANNED_HOURS * 100 }).map((h) => h / 100),
  { nil: null },
);

const member: fc.Arbitrary<SummaryMember> = fc.record({
  userId,
  plannedHours,
});

// One membership per user, as the memberships primary key enforces.
const members = fc.uniqueArray(member, {
  selector: (m) => m.userId,
  maxLength: 6,
});

const entry: fc.Arbitrary<SummaryEntry> = fc.record({
  authorId: userId,
  entryDate: isoDate,
  hours: entryHours,
  type: fc.constantFrom(...ENTRY_TYPES),
});

// Entries the database and entry validation would reject: hours at or below
// 0, NaN hours, or a type that is not one of the listed types.
const unknownType = fc
  .string({ minLength: 1 })
  .filter((t) => !(ENTRY_TYPES as readonly string[]).includes(t))
  .map((t) => t as unknown as EntryType);
const invalidEntry: fc.Arbitrary<SummaryEntry> = fc.oneof(
  fc.record({
    authorId: userId,
    entryDate: isoDate,
    hours: fc.oneof(
      fc.constant(Number.NaN),
      fc.double({ max: 0, noNaN: true }),
    ),
    type: fc.constantFrom(...ENTRY_TYPES),
  }),
  fc.record({
    authorId: userId,
    entryDate: isoDate,
    hours: entryHours,
    type: unknownType,
  }),
);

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

  test("entries with hours at or below 0, NaN hours or an unknown type change nothing", () => {
    fc.assert(
      fc.property(
        members,
        entries,
        fc.array(invalidEntry, { minLength: 1, maxLength: 10 }),
        range,
        (ms, es, bad, r) => {
          const expected = summarizeContributions(ms, es, r);
          expect(summarizeContributions(ms, [...bad, ...es], r)).toEqual(
            expected,
          );
          expect(summarizeContributions(ms, [...es, ...bad], r)).toEqual(
            expected,
          );
        },
      ),
    );
  });
});

// #137: the digest sums author and hours rows with contributorHours; its
// numbers must be the dashboard's, which calls summarizeContributions with
// no date range.
describe("contributorHours properties", () => {
  // Entries the database allows (one of the listed types) and ones with
  // hours it would reject, which both functions must skip.
  const badHours: fc.Arbitrary<SummaryEntry> = fc.record({
    authorId: userId,
    entryDate: isoDate,
    hours: fc.oneof(
      fc.constant(Number.NaN),
      fc.double({ max: 0, noNaN: true }),
    ),
    type: fc.constantFrom(...ENTRY_TYPES),
  });
  const anyEntries = fc.array(fc.oneof(entry, badHours), { maxLength: 40 });
  // Members may repeat here, to check both keep only the first membership.
  const anyMembers = fc.array(member, { maxLength: 8 });

  test("gives the dashboard's logged hours and planned minus logged for every contributor", () => {
    fc.assert(
      fc.property(anyMembers, anyEntries, (ms, es) => {
        const dashboard = summarizeContributions(ms, es);
        const rows = contributorHours(
          ms,
          es.map((e) => ({ authorId: e.authorId, hours: e.hours })),
        );
        expect(rows).toEqual(
          dashboard.contributors.map((c) => ({
            userId: c.userId,
            plannedHours: c.plannedHours,
            loggedHours: c.loggedHours,
            difference: c.difference,
          })),
        );
      }),
    );
  });
});

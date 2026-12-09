// Property-based tests for "Entry validation" in docs/PRD.md (#46). The
// example tests in entry-validation.test.ts cover the edge cases by name;
// these check that the hours and date rules hold for any value.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { ENTRY_TYPES } from "@/lib/entry-types";
import { validateEntry, type EntryInput } from "@/lib/entry-validation";

const DAY_MS = 24 * 60 * 60 * 1000;

// Days from 2000-01-01 to about 2099, so "today" plus a few years is still a
// four-digit year.
const dayNumber = fc.integer({
  min: Date.UTC(2000, 0, 1) / DAY_MS,
  max: Date.UTC(2099, 0, 1) / DAY_MS,
});

const isoDay = (day: number): string =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);

const validInput = (overrides: Partial<EntryInput>): EntryInput => ({
  date: "2026-01-15",
  hours: "1",
  type: "work",
  details: "Wrote the summary",
  link: "",
  ...overrides,
});

const TODAY = "2026-12-08";

const hoursErrors = (hours: string) => {
  const result = validateEntry(validInput({ hours }), TODAY);
  return result.ok ? [] : result.errors.filter((e) => e.field === "hours");
};

// Whole hundredths written as the form would post them: "3", "3.5" or "3.25".
const asHoursText = (hundredths: number): string => {
  const text = (hundredths / 100).toFixed(2);
  return text.replace(/\.?0+$/, "") || "0";
};

describe("validateEntry hours properties", () => {
  test("any hours at or below 0 are rejected with the 'greater than 0' message", () => {
    fc.assert(
      fc.property(fc.integer({ min: -100_000, max: 0 }), (h) => {
        expect(hoursErrors(asHoursText(h))).toEqual([
          { field: "hours", message: "Hours must be greater than 0." },
        ]);
      }),
    );
  });

  test("any hours above 24 are rejected with the 'more than 24' message", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2401, max: 100_000 }), (h) => {
        expect(hoursErrors(asHoursText(h))).toEqual([
          { field: "hours", message: "Hours cannot be more than 24." },
        ]);
      }),
    );
  });

  test("any number at or below 0, or above 24, is rejected, however it is written", () => {
    const outOfRange = fc.oneof(
      fc.double({ max: 0, noNaN: true }),
      fc.double({ min: 24, minExcluded: true, noNaN: true }),
    );
    fc.assert(
      fc.property(outOfRange, (h) => {
        const result = validateEntry(validInput({ hours: String(h) }), TODAY);
        expect(result.ok).toBe(false);
        expect(hoursErrors(String(h))).toHaveLength(1);
      }),
    );
  });

  test("any hours above 0 and up to 24, with at most two decimals, are accepted", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 2400 }), (h) => {
        const result = validateEntry(
          validInput({ hours: asHoursText(h) }),
          TODAY,
        );
        expect(result).toMatchObject({ ok: true, entry: { hours: h / 100 } });
      }),
    );
  });
});

describe("validateEntry date properties", () => {
  test("any date after today is rejected as in the future", () => {
    fc.assert(
      fc.property(
        dayNumber,
        fc.integer({ min: 1, max: 3650 }),
        (today, ahead) => {
          const result = validateEntry(
            validInput({ date: isoDay(today + ahead) }),
            isoDay(today),
          );
          expect(result).toEqual({
            ok: false,
            errors: [
              { field: "date", message: "Date cannot be in the future." },
            ],
          });
        },
      ),
    );
  });

  test("today and any earlier date are accepted", () => {
    fc.assert(
      fc.property(
        dayNumber,
        fc.integer({ min: 0, max: 3650 }),
        fc.constantFrom(...ENTRY_TYPES),
        (today, back, type) => {
          const date = isoDay(today - back);
          const result = validateEntry(
            validInput({ date, type }),
            isoDay(today),
          );
          expect(result).toMatchObject({ ok: true, entry: { date, type } });
        },
      ),
    );
  });
});

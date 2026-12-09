// Property-based tests for "Entry validation" in docs/PRD.md (#46). The
// example tests in entry-validation.test.ts cover the edge cases by name;
// these check that the hours and date rules hold for any value.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { ENTRY_TYPES } from "@/lib/entry-types";
import {
  todayForEntries,
  validateEntry,
  type EntryInput,
} from "@/lib/entry-validation";

const DAY_MS = 24 * 60 * 60 * 1000;

// Days from 2000-01-01 to about 2099, so "today" plus a few years is still a
// four-digit year.
const dayNumber = fc.integer({
  min: Date.UTC(2000, 0, 1) / DAY_MS,
  max: Date.UTC(2099, 0, 1) / DAY_MS,
});

const isoDay = (day: number): string =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);

const dayOf = (iso: string): number => Date.parse(iso) / DAY_MS;

const pad = (n: number, width: number): string =>
  String(n).padStart(width, "0");

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

// Written out rather than asked of Date, so the test does not share the
// implementation's way of checking a date.
const daysInMonth = (year: number, month: number): number =>
  [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][
    month - 1
  ];

const year = fc.integer({ min: 2000, max: 2099 });

// February 29 of a leap year from 2000 to 2096 (2000 is one: divisible by 400).
const leapDay = fc
  .integer({ min: 0, max: 24 })
  .map((i) => `${2000 + 4 * i}-02-29`);

// YYYY-MM-DD text that names no calendar day: February 29 of a year that is
// not a leap year, a day past the end of its month, day 00, or month 00 or
// 13 to 99.
const invalidDate = fc.oneof(
  year.filter((y) => !isLeapYear(y)).map((y) => `${y}-02-29`),
  fc
    .tuple(
      year,
      fc.integer({ min: 1, max: 12 }),
      fc.integer({ min: 0, max: 99 }),
    )
    .filter(([y, m, d]) => d === 0 || d > daysInMonth(y, m))
    .map(([y, m, d]) => `${y}-${pad(m, 2)}-${pad(d, 2)}`),
  fc
    .tuple(
      year,
      fc.oneof(fc.constant(0), fc.integer({ min: 13, max: 99 })),
      fc.integer({ min: 1, max: 28 }),
    )
    .map(([y, m, d]) => `${y}-${pad(m, 2)}-${pad(d, 2)}`),
);

const validInput = (overrides: Partial<EntryInput>): EntryInput => ({
  date: "2026-01-15",
  hours: "1",
  type: "work",
  details: "Wrote the summary",
  link: "",
  ...overrides,
});

const TODAY = "2026-12-08";

const validateHours = (hours: string) =>
  validateEntry(validInput({ hours }), TODAY);

const hoursErrors = (hours: string) => {
  const result = validateHours(hours);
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

  // Any double out of range, written as a plain decimal with up to two
  // decimals (toFixed). Bounded so toFixed never switches to an exponent.
  const plainOutOfRange = fc
    .tuple(
      fc.oneof(
        fc.double({ min: -1e15, max: 0, noNaN: true }),
        fc.double({ min: 24, max: 1e15, minExcluded: true, noNaN: true }),
      ),
      fc.integer({ min: 0, max: 2 }),
    )
    .map(([h, decimals]) => h.toFixed(decimals))
    // Rounding to two decimals can land on 24 or 0.01; only keep values that
    // are still out of range as written.
    .filter((text) => Number(text) <= 0 || Number(text) > 24);

  test("any plain decimal at or below 0, or above 24, is rejected with the range message", () => {
    fc.assert(
      fc.property(plainOutOfRange, (text) => {
        const result = validateHours(text);
        expect(result.ok ? [] : result.errors).toEqual([
          {
            field: "hours",
            message:
              Number(text) <= 0
                ? "Hours must be greater than 0."
                : "Hours cannot be more than 24.",
          },
        ]);
      }),
    );
  });

  test("hours written with an exponent or as Infinity are rejected as not a number", () => {
    const exponentOrInfinity = fc
      .oneof(
        fc.constantFrom(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
        fc.double({ noNaN: true }).filter((h) => /e/.test(String(h))),
      )
      .map(String);
    fc.assert(
      fc.property(exponentOrInfinity, (text) => {
        const result = validateHours(text);
        expect(result.ok ? [] : result.errors).toEqual([
          { field: "hours", message: "Hours must be a number." },
        ]);
      }),
    );
  });

  test("empty or blank hours are rejected as required", () => {
    const blank = fc
      .array(fc.constantFrom(" ", "\t", "\n"), { maxLength: 5 })
      .map((chars) => chars.join(""));
    fc.assert(
      fc.property(blank, (text) => {
        expect(hoursErrors(text)).toEqual([
          { field: "hours", message: "Hours are required." },
        ]);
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

  test("a leap day is accepted on or after it and rejected as in the future before it", () => {
    fc.assert(
      fc.property(
        leapDay,
        fc.integer({ min: -3650, max: 3650 }),
        (date, offset) => {
          const today = isoDay(dayOf(date) + offset);
          const result = validateEntry(validInput({ date }), today);
          if (offset >= 0) {
            expect(result).toMatchObject({ ok: true, entry: { date } });
          } else {
            expect(result).toEqual({
              ok: false,
              errors: [
                { field: "date", message: "Date cannot be in the future." },
              ],
            });
          }
        },
      ),
    );
  });

  test("any date that names no calendar day is rejected as invalid", () => {
    fc.assert(
      fc.property(invalidDate, dayNumber, (date, today) => {
        expect(validateEntry(validInput({ date }), isoDay(today))).toEqual({
          ok: false,
          errors: [{ field: "date", message: "Enter a valid date." }],
        });
      }),
    );
  });
});

describe("todayForEntries properties", () => {
  // Any instant from 2000 to 2099.
  const now = fc.date({
    min: new Date(Date.UTC(2000, 0, 1)),
    max: new Date(Date.UTC(2099, 0, 1)),
    noInvalidDate: true,
  });

  test("the date it returns is accepted and the next day is rejected", () => {
    fc.assert(
      fc.property(now, (instant) => {
        const today = todayForEntries(instant);
        expect(validateEntry(validInput({ date: today }), today)).toMatchObject(
          { ok: true },
        );
        const tomorrow = isoDay(dayOf(today) + 1);
        expect(validateEntry(validInput({ date: tomorrow }), today)).toEqual({
          ok: false,
          errors: [{ field: "date", message: "Date cannot be in the future." }],
        });
      }),
    );
  });

  test("no time zone's own today is rejected as in the future", () => {
    // UTC offsets in use run from -12:00 to +14:00, in quarter hours.
    const offsetMinutes = fc
      .integer({ min: -12 * 4, max: 14 * 4 })
      .map((q) => q * 15);
    fc.assert(
      fc.property(now, offsetMinutes, (instant, offset) => {
        const localToday = new Date(instant.getTime() + offset * 60_000)
          .toISOString()
          .slice(0, 10);
        const result = validateEntry(
          validInput({ date: localToday }),
          todayForEntries(instant),
        );
        expect(result).toMatchObject({ ok: true });
      }),
    );
  });
});

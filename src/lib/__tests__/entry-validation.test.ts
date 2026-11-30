import { describe, expect, test } from "vitest";
import {
  todayForEntries,
  validateEntry,
  type EntryInput,
} from "@/lib/entry-validation";

const TODAY = "2026-11-29";

const valid: EntryInput = {
  date: "2026-11-14",
  hours: "1.5",
  type: "work",
  details: "Wrote the migration.",
  link: "",
};

function errorsFor(input: Partial<EntryInput>, today = TODAY) {
  const result = validateEntry({ ...valid, ...input }, today);
  return result.ok ? [] : result.errors;
}

describe("validateEntry: date", () => {
  test.each(["", "   "])("requires a date (%j)", (date) => {
    expect(errorsFor({ date })).toEqual([
      { field: "date", message: "Date is required." },
    ]);
  });

  test.each([
    "14/11/2026",
    "2026-11-1",
    "yesterday",
    "2026-02-30",
    "2026-13-01",
  ])("rejects %j as not a valid date", (date) => {
    expect(errorsFor({ date })).toEqual([
      { field: "date", message: "Enter a valid date." },
    ]);
  });

  test.each(["2026-11-30", "2027-01-01", "2999-01-01"])(
    "rejects %j because it is after today",
    (date) => {
      expect(errorsFor({ date })).toEqual([
        { field: "date", message: "Date cannot be in the future." },
      ]);
    },
  );

  test.each([TODAY, "2026-11-28", "2020-02-29"])("accepts %j", (date) => {
    expect(errorsFor({ date })).toEqual([]);
  });

  test("measures the future against the today it is given", () => {
    expect(errorsFor({ date: "2026-11-30" }, "2026-11-30")).toEqual([]);
  });
});

// "Today" is the calendar date in New York, whatever timezone the server runs in.
describe("todayForEntries", () => {
  test.each([
    ["2026-11-29T04:59:59Z", "2026-11-28", "one second before midnight EST"],
    ["2026-11-29T05:00:00Z", "2026-11-29", "midnight EST"],
    ["2026-07-04T03:59:59Z", "2026-07-03", "one second before midnight EDT"],
    ["2026-07-04T04:00:00Z", "2026-07-04", "midnight EDT"],
    ["2026-03-08T04:59:59Z", "2026-03-07", "the night clocks spring forward"],
    ["2026-03-08T05:00:00Z", "2026-03-08", "the day clocks spring forward"],
    ["2026-11-01T03:59:59Z", "2026-10-31", "the night clocks fall back"],
    ["2026-11-01T04:00:00Z", "2026-11-01", "the day clocks fall back"],
    ["2026-01-01T04:59:59Z", "2025-12-31", "New Year's Eve in New York"],
  ])("at %s it is %s (%s)", (instant, expected) => {
    expect(todayForEntries(new Date(instant))).toBe(expected);
  });
});

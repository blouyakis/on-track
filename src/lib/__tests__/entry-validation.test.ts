import { describe, expect, test } from "vitest";
import { validateEntry, type EntryInput } from "@/lib/entry-validation";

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

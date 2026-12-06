import { describe, expect, test } from "vitest";
import { parseReportRange } from "@/lib/report-range";

describe("parseReportRange", () => {
  test("leaves both ends open when neither date is given (all dates)", () => {
    expect(parseReportRange({ from: "", to: "" })).toEqual({
      range: {},
      errors: [],
    });
  });

  test("bounds only the start when only the start date is given", () => {
    expect(parseReportRange({ from: "2026-11-01", to: "" })).toEqual({
      range: { from: "2026-11-01" },
      errors: [],
    });
  });

  test("bounds only the end when only the end date is given", () => {
    expect(parseReportRange({ from: "", to: "2026-11-30" })).toEqual({
      range: { to: "2026-11-30" },
      errors: [],
    });
  });

  test("accepts a range of a single day", () => {
    expect(parseReportRange({ from: "2026-11-15", to: "2026-11-15" })).toEqual({
      range: { from: "2026-11-15", to: "2026-11-15" },
      errors: [],
    });
  });

  test("rejects a start date after the end date and applies neither", () => {
    expect(parseReportRange({ from: "2026-11-30", to: "2026-11-01" })).toEqual({
      range: {},
      errors: [
        {
          field: "from",
          message: "The start date must be on or before the end date.",
        },
      ],
    });
  });

  test.each(["2026/11/01", "abc", "2026-1-01", "20261101"])(
    "rejects %s as a start date that is not YYYY-MM-DD",
    (from) => {
      expect(parseReportRange({ from, to: "" })).toEqual({
        range: {},
        errors: [{ field: "from", message: "Enter a valid date." }],
      });
    },
  );

  test("rejects an end date that does not exist", () => {
    expect(parseReportRange({ from: "", to: "2026-02-30" })).toEqual({
      range: {},
      errors: [{ field: "to", message: "Enter a valid date." }],
    });
  });

  test("reports both fields when both are invalid, start first", () => {
    expect(parseReportRange({ from: "x", to: "y" }).errors).toEqual([
      { field: "from", message: "Enter a valid date." },
      { field: "to", message: "Enter a valid date." },
    ]);
  });

  test("keeps a valid end date when the start date is invalid", () => {
    expect(parseReportRange({ from: "x", to: "2026-11-30" }).range).toEqual({
      to: "2026-11-30",
    });
  });

  test("trims spaces around the dates", () => {
    expect(
      parseReportRange({ from: " 2026-11-01 ", to: "\t2026-11-30\n" }),
    ).toEqual({ range: { from: "2026-11-01", to: "2026-11-30" }, errors: [] });
  });

  test("treats a date of only spaces as not given", () => {
    expect(parseReportRange({ from: "   ", to: "" })).toEqual({
      range: {},
      errors: [],
    });
  });

  test("allows an end date in the future", () => {
    expect(parseReportRange({ from: "", to: "2099-12-31" })).toEqual({
      range: { to: "2099-12-31" },
      errors: [],
    });
  });
});

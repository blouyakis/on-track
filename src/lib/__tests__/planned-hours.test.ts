import { describe, expect, test } from "vitest";
import { parsePlannedHours } from "@/lib/planned-hours";

describe("parsePlannedHours: accepted input", () => {
  test("a whole number of hours is accepted", () => {
    expect(parsePlannedHours("40")).toEqual({ ok: true, value: 40 });
  });

  test("hours with up to two decimal places are accepted", () => {
    expect(parsePlannedHours("12.5")).toEqual({ ok: true, value: 12.5 });
    expect(parsePlannedHours("0.25")).toEqual({ ok: true, value: 0.25 });
    expect(parsePlannedHours(".75")).toEqual({ ok: true, value: 0.75 });
  });

  test("0 is accepted", () => {
    expect(parsePlannedHours("0")).toEqual({ ok: true, value: 0 });
  });

  test("the upper limit of 10000 is accepted", () => {
    expect(parsePlannedHours("10000")).toEqual({ ok: true, value: 10000 });
  });

  test("spaces around the number are ignored", () => {
    expect(parsePlannedHours("  8 ")).toEqual({ ok: true, value: 8 });
  });

  // Trailing zeros add no precision: 1.500 is 1.5, which the database
  // stores as is.
  test("trailing zeros after two decimal places are accepted", () => {
    expect(parsePlannedHours("1.500")).toEqual({ ok: true, value: 1.5 });
    expect(parsePlannedHours("2.0000")).toEqual({ ok: true, value: 2 });
  });

  test("one or two decimal places are accepted, with or without trailing zeros", () => {
    expect(parsePlannedHours("1.5")).toEqual({ ok: true, value: 1.5 });
    expect(parsePlannedHours("1.25")).toEqual({ ok: true, value: 1.25 });
    expect(parsePlannedHours("1.2500")).toEqual({ ok: true, value: 1.25 });
  });

  // A minus sign on zero is still zero, not a negative number.
  test("-0 is accepted as 0", () => {
    for (const raw of ["-0", "-0.00"]) {
      const result = parsePlannedHours(raw);
      expect(result.ok && Object.is(result.value, 0)).toBe(true);
    }
  });

  // An empty field clears the planned hours, which are then unset.
  test("an empty value clears the planned hours", () => {
    expect(parsePlannedHours("")).toEqual({ ok: true, value: null });
    expect(parsePlannedHours("   ")).toEqual({ ok: true, value: null });
  });
});

describe("parsePlannedHours: rejected input", () => {
  test("text that is not a number is rejected", () => {
    for (const raw of [
      "ten",
      "1e3",
      "12,5",
      "Infinity",
      "NaN",
      "0x10",
      "1.",
      ".",
    ]) {
      expect(parsePlannedHours(raw)).toEqual({
        ok: false,
        message: "Planned hours must be a number.",
      });
    }
  });

  test("negative hours are rejected", () => {
    expect(parsePlannedHours("-1")).toEqual({
      ok: false,
      message: "Planned hours cannot be negative.",
    });
  });

  // The planned_hours column is numeric(7, 2); the database would round more.
  test("more than two decimal places are rejected", () => {
    expect(parsePlannedHours("1.255")).toEqual({
      ok: false,
      message: "Planned hours can have at most two decimal places.",
    });
  });

  // Found by mutation testing (#47): a trailing zero does not hide a third
  // decimal place. 1.0010 is 1.001, which the database would round.
  test("more than two decimal places are rejected even with trailing zeros", () => {
    for (const raw of ["1.0010", "2.0050"]) {
      expect(parsePlannedHours(raw)).toEqual({
        ok: false,
        message: "Planned hours can have at most two decimal places.",
      });
    }
  });

  // Found by mutation testing (#47): the extra decimal place need not come
  // straight after the first two.
  test("a nonzero digit after more zeros is still a third decimal place", () => {
    expect(parsePlannedHours("1.0005")).toEqual({
      ok: false,
      message: "Planned hours can have at most two decimal places.",
    });
  });

  test("more than 10000 hours are rejected", () => {
    expect(parsePlannedHours("10000.01")).toEqual({
      ok: false,
      message: "Planned hours cannot be more than 10000.",
    });
  });
});

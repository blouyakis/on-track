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

  // An empty field clears the planned hours, which are then unset.
  test("an empty value clears the planned hours", () => {
    expect(parsePlannedHours("")).toEqual({ ok: true, value: null });
    expect(parsePlannedHours("   ")).toEqual({ ok: true, value: null });
  });
});

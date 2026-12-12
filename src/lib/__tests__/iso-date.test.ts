import { describe, expect, test } from "vitest";
import { isIsoDate } from "@/lib/iso-date";

// Filters and report ranges read dates from the URL with this. It had no
// test file of its own until mutation testing (#47) showed that the shape
// check was not pinned: JavaScript's date parser alone accepts "2026-01".
describe("isIsoDate", () => {
  test.each(["2026-11-30", "2028-02-29", "2026-01-01"])("accepts %s", (v) => {
    expect(isIsoDate(v)).toBe(true);
  });

  test.each([
    "",
    "2026",
    "2026-01",
    "2026-1-05",
    "2026-02-30",
    "2026-13-01",
    "2026-11-30T00:00",
    " 2026-11-30",
  ])("rejects %j", (v) => {
    expect(isIsoDate(v)).toBe(false);
  });
});

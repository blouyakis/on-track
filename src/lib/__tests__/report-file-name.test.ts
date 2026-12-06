import { describe, expect, test } from "vitest";
import { reportFileName } from "@/lib/report-file-name";

describe("reportFileName", () => {
  test("names a summary report after the project, the kind and the range", () => {
    expect(
      reportFileName("Capstone", "summary", {
        from: "2026-11-01",
        to: "2026-11-30",
      }),
    ).toBe("ontrack-capstone-summary-2026-11-01-to-2026-11-30.pdf");
  });

  test("names a detailed report", () => {
    expect(reportFileName("Capstone", "detailed", {})).toBe(
      "ontrack-capstone-detailed-all-dates.pdf",
    );
  });

  test("says start when the range has no start date", () => {
    expect(reportFileName("Capstone", "summary", { to: "2026-11-30" })).toBe(
      "ontrack-capstone-summary-start-to-2026-11-30.pdf",
    );
  });

  test("says today when the range has no end date", () => {
    expect(reportFileName("Capstone", "summary", { from: "2026-11-01" })).toBe(
      "ontrack-capstone-summary-2026-11-01-to-today.pdf",
    );
  });

  test("turns spaces, slashes and quotes into single dashes", () => {
    expect(reportFileName(` Team "A" / Fall 2026! `, "summary", {})).toBe(
      "ontrack-team-a-fall-2026-summary-all-dates.pdf",
    );
  });

  test.each(["", "   ", "项目", "!!!"])(
    "falls back to project when the name %j leaves nothing",
    (name) => {
      expect(reportFileName(name, "detailed", {})).toBe(
        "ontrack-project-detailed-all-dates.pdf",
      );
    },
  );
});

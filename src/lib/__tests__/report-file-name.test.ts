import { describe, expect, test } from "vitest";
import { reportFileName } from "@/lib/report-file-name";

const GENERATED_ON = "2026-12-05";

describe("reportFileName", () => {
  test("names a summary report after the project, the kind and the range", () => {
    expect(
      reportFileName(
        "Capstone",
        "summary",
        { from: "2026-11-01", to: "2026-11-30" },
        GENERATED_ON,
      ),
    ).toBe("ontrack-capstone-summary-2026-11-01-to-2026-11-30.pdf");
  });

  test("names a detailed report", () => {
    expect(reportFileName("Capstone", "detailed", {}, GENERATED_ON)).toBe(
      "ontrack-capstone-detailed-all-dates.pdf",
    );
  });

  test("says start when the range has no start date", () => {
    expect(
      reportFileName("Capstone", "summary", { to: "2026-11-30" }, GENERATED_ON),
    ).toBe("ontrack-capstone-summary-start-to-2026-11-30.pdf");
  });

  test("ends an open range on the day the report was made", () => {
    expect(
      reportFileName(
        "Capstone",
        "summary",
        { from: "2026-11-01" },
        GENERATED_ON,
      ),
    ).toBe("ontrack-capstone-summary-2026-11-01-to-2026-12-05.pdf");
  });

  test("turns spaces, slashes and quotes into single dashes", () => {
    expect(
      reportFileName(` Team "A" / Fall 2026! `, "summary", {}, GENERATED_ON),
    ).toBe("ontrack-team-a-fall-2026-summary-all-dates.pdf");
  });

  test.each(["", "   ", "项目", "!!!"])(
    "falls back to project when the name %j leaves nothing",
    (name) => {
      expect(reportFileName(name, "detailed", {}, GENERATED_ON)).toBe(
        "ontrack-project-detailed-all-dates.pdf",
      );
    },
  );

  test.each([
    ["Équipe Café", "equipe-cafe"],
    ["Ñandú Über Straße", "nandu-uber-stra-e"],
  ])("keeps the letters of %j without their accents", (name, slug) => {
    expect(reportFileName(name, "summary", {}, GENERATED_ON)).toBe(
      `ontrack-${slug}-summary-all-dates.pdf`,
    );
  });
});

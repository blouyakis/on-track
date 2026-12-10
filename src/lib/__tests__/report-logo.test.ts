import { describe, expect, test } from "vitest";
import { LOGO_SVG } from "@/lib/logo";
import {
  buildDetailedReport,
  buildSummaryReport,
  type ReportInput,
} from "@/lib/report-document";
import { textsOf } from "./report-test-helpers";

const input: ReportInput = {
  projectName: "Capstone",
  generatedOn: "2026-12-07",
  range: {},
  members: [],
  entries: [],
};

type Node = Record<string, unknown>;

describe.each([
  ["summary", buildSummaryReport, "Summary report"],
  ["detailed", buildDetailedReport, "Detailed report"],
] as const)("the %s report header", (_name, build, title) => {
  const content = build(input).content as unknown as Node[];
  const first = content[0];
  const columns = first.columns as Node[];

  test("starts with the logo, then the title beside it", () => {
    expect(columns).toHaveLength(2);
    expect(columns[0]).toMatchObject({ svg: LOGO_SVG });
    expect(textsOf(columns[1])).toEqual([title]);
  });

  test("draws the logo as a 26pt square, 8pt from the title", () => {
    expect(columns[0]).toMatchObject({ width: 26, height: 26 });
    expect(first).toMatchObject({ columnGap: 8 });
  });

  // The 22pt Inter title from #118: 2pt down centres the logo on its
  // capital letters, checked on a rendered PDF.
  test("drops the logo 2pt so it centres on the 22pt title", () => {
    expect(columns[0]).toMatchObject({ margin: [0, 2, 0, 0] });
  });

  test("still reads the title first", () => {
    expect(textsOf(content)[0]).toBe(title);
  });
});

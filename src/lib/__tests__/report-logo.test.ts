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

  test("starts with the logo, then OnTrack beside it", () => {
    expect(columns).toHaveLength(2);
    expect(columns[0]).toMatchObject({ svg: LOGO_SVG });
    expect(textsOf(columns[1])).toEqual(["OnTrack"]);
  });

  test("draws the logo as a 26pt square, 8pt from OnTrack", () => {
    expect(columns[0]).toMatchObject({ width: 26, height: 26 });
    expect(first).toMatchObject({ columnGap: 8 });
  });

  // Measured on a rendered PDF (#131): OnTrack's capital letters (22pt
  // Inter semibold) run from 64.0pt to 79.9pt down the page, centred at
  // 72.0pt. With the 2pt drop from #120 the logo's centre was at 71.0pt,
  // 1pt high; a 3pt drop centres it.
  test("sets OnTrack in the title style and drops the logo 3pt to centre it", () => {
    expect(columns[1]).toMatchObject({ style: "title" });
    expect(columns[0]).toMatchObject({ margin: [0, 3, 0, 0] });
  });

  test("puts the report's name beside the project name on the next line", () => {
    expect(content[1]).toMatchObject({ style: "project" });
    expect(textsOf(content[1])).toEqual([title, " · ", "Capstone"]);
  });

  test("reads OnTrack, then the report's name, then the project", () => {
    expect(textsOf(content).slice(0, 4)).toEqual([
      "OnTrack",
      title,
      " · ",
      "Capstone",
    ]);
  });
});

import { describe, expect, test } from "vitest";
import {
  buildSummaryReport,
  type ReportEntry,
  type ReportInput,
  type ReportMember,
} from "@/lib/report-document";
import type { DateRange } from "@/lib/contribution-summary";
import { tablesOf, textsOf } from "./report-test-helpers";

const contributor = (userId: string): ReportMember => ({
  userId,
  email: `${userId}@example.com`,
  role: "contributor",
});

const overseer = (userId: string): ReportMember => ({
  userId,
  email: `${userId}@example.com`,
  role: "overseer",
});

let nextId = 1;
const entry = (
  author_id: string,
  entry_date: string,
  hours: number,
  type = "work",
): ReportEntry => {
  const id = `e${nextId++}`;
  return {
    id,
    author_id,
    entry_date,
    hours,
    type,
    details: `Details of ${id}`,
    link: null,
    attendees: null,
    decisions: null,
    action_items: null,
    created_at: `${entry_date}T12:00:00Z`,
  };
};

const input = (
  members: ReportMember[],
  entries: ReportEntry[],
  range: DateRange = {},
): ReportInput => ({
  projectName: "Capstone",
  generatedOn: "2026-12-05",
  range,
  members,
  entries,
});

// The summary table as rows of cell text, without its header row.
const rowsOf = (report: ReturnType<typeof buildSummaryReport>): string[][] => {
  const tables = tablesOf(report.content);
  expect(tables).toHaveLength(1);
  return tables[0].slice(1);
};

describe("buildSummaryReport: the table", () => {
  test("has a header row naming the columns", () => {
    const report = buildSummaryReport(input([contributor("ana")], []));

    expect(tablesOf(report.content)[0][0]).toEqual([
      "Contributor",
      "Planned",
      "Logged",
      "Diff. (range)",
      "Share",
      "Entries",
    ]);
  });

  test("has one row per contributor in members order, then a total, and leaves out the overseer", () => {
    const report = buildSummaryReport(
      input([contributor("ben"), overseer("olga"), contributor("ana")], []),
    );

    expect(rowsOf(report).map((row) => row[0])).toEqual([
      "ben@example.com",
      "ana@example.com",
      "Total",
    ]);
  });

  test("sums each contributor's hours and counts their entries", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana"), contributor("ben")],
        [
          entry("ana", "2026-11-10", 2),
          entry("ben", "2026-11-11", 1.5, "meeting"),
          entry("ana", "2026-11-12", 3.25, "review"),
        ],
      ),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "Not set", "5.25", "Not set", "78%", "2"],
      ["ben@example.com", "Not set", "1.5", "Not set", "22%", "1"],
      ["Total", "Not set", "6.75", "Not set", "100%", "3"],
    ]);
  });

  test("counts entries on the start and end dates and leaves out those outside", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana")],
        [
          entry("ana", "2026-10-31", 8),
          entry("ana", "2026-11-01", 1),
          entry("ana", "2026-11-30", 2),
          entry("ana", "2026-12-01", 8),
        ],
        { from: "2026-11-01", to: "2026-11-30" },
      ),
    );

    expect(rowsOf(report)[0]).toEqual([
      "ana@example.com",
      "Not set",
      "3",
      "Not set",
      "100%",
      "2",
    ]);
  });

  test("shows every contributor with 0 hours and 0% when there are no entries", () => {
    const report = buildSummaryReport(
      input([contributor("ana"), contributor("ben")], []),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "Not set", "0", "Not set", "0%", "0"],
      ["ben@example.com", "Not set", "0", "Not set", "0%", "0"],
      ["Total", "Not set", "0", "Not set", "0%", "0"],
    ]);
  });

  test("shows 0 hours and 0% when every entry is outside the date range", () => {
    const report = buildSummaryReport(
      input([contributor("ana")], [entry("ana", "2026-10-01", 4)], {
        from: "2026-11-01",
        to: "2026-11-30",
      }),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "Not set", "0", "Not set", "0%", "0"],
      ["Total", "Not set", "0", "Not set", "0%", "0"],
    ]);
  });

  test("gives shares that add up to 100 when hours split three ways", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana"), contributor("ben"), contributor("cy")],
        [
          entry("ana", "2026-11-10", 1),
          entry("ben", "2026-11-10", 1),
          entry("cy", "2026-11-10", 1),
        ],
      ),
    );

    expect(rowsOf(report).map((row) => row[4])).toEqual([
      "34%",
      "33%",
      "33%",
      "100%",
    ]);
  });

  test("keeps a contributor with no entries, at 0, beside one with hours", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana"), contributor("ben")],
        [entry("ana", "2026-11-10", 2)],
      ),
    );

    expect(rowsOf(report)[1]).toEqual([
      "ben@example.com",
      "Not set",
      "0",
      "Not set",
      "0%",
      "0",
    ]);
  });

  test("adds decimal hours without floating-point drift", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana")],
        [entry("ana", "2026-11-10", 0.1), entry("ana", "2026-11-11", 0.2)],
      ),
    );

    expect(rowsOf(report)[0][2]).toBe("0.3");
  });

  test("leaves out entries by someone who is not in members", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana")],
        [entry("ana", "2026-11-10", 2), entry("ghost", "2026-11-10", 5)],
      ),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "Not set", "2", "Not set", "100%", "1"],
      ["Total", "Not set", "2", "Not set", "100%", "1"],
    ]);
  });

  // Found by mutation testing (#47). The database allows only the listed
  // types; an entry of another type is left out, as on the dashboard.
  test("leaves out entries of a type it does not know", () => {
    const report = buildSummaryReport(
      input(
        [contributor("ana")],
        [
          entry("ana", "2026-11-10", 2),
          entry("ana", "2026-11-11", 3, "coding"),
        ],
      ),
    );

    expect(rowsOf(report)[0]).toEqual([
      "ana@example.com",
      "Not set",
      "2",
      "Not set",
      "100%",
      "1",
    ]);
  });

  test("says so when the project has no contributors", () => {
    const report = buildSummaryReport(input([overseer("olga")], []));

    expect(tablesOf(report.content)).toEqual([]);
    expect(textsOf(report.content)).toContain(
      "This project has no contributors yet.",
    );
  });
});

describe("buildSummaryReport: planned hours and the difference", () => {
  const planned = (userId: string, plannedHours: number | null) => ({
    ...contributor(userId),
    plannedHours,
  });

  test("shows each contributor's planned hours and planned minus logged, as the dashboard does", () => {
    const report = buildSummaryReport(
      input(
        [planned("ana", 10), planned("ben", 2)],
        [entry("ana", "2026-11-10", 5.25), entry("ben", "2026-11-10", 3)],
      ),
    );

    expect(rowsOf(report).slice(0, 2)).toEqual([
      ["ana@example.com", "10", "5.25", "4.75", "64%", "1"],
      ["ben@example.com", "2", "3", "-1", "36%", "1"],
    ]);
  });

  test("shows Not set when the overseer has not set planned hours", () => {
    const report = buildSummaryReport(
      input([planned("ana", null), contributor("ben")], []),
    );

    expect(rowsOf(report).map((row) => [row[1], row[3]])).toEqual([
      ["Not set", "Not set"],
      ["Not set", "Not set"],
      ["Not set", "Not set"],
    ]);
  });

  test("takes the difference from the hours logged in the date range", () => {
    const report = buildSummaryReport(
      input(
        [planned("ana", 10)],
        [entry("ana", "2026-10-31", 4), entry("ana", "2026-11-05", 3)],
        { from: "2026-11-01" },
      ),
    );

    expect(rowsOf(report)[0]).toEqual([
      "ana@example.com",
      "10",
      "3",
      "7",
      "100%",
      "1",
    ]);
  });

  test("totals planned hours and differences of the contributors who have planned hours", () => {
    const report = buildSummaryReport(
      input(
        [planned("ana", 10), planned("ben", 2), planned("cy", null)],
        [
          entry("ana", "2026-11-10", 4),
          entry("ben", "2026-11-10", 3),
          entry("cy", "2026-11-10", 1),
        ],
      ),
    );

    expect(rowsOf(report)[3]).toEqual(["Total", "12", "8", "5", "100%", "3"]);
  });

  test("adds planned hours and differences without floating-point drift", () => {
    const report = buildSummaryReport(
      input(
        [planned("ana", 0.1), planned("ben", 0.2)],
        [entry("ana", "2026-11-10", 0.05)],
      ),
    );

    expect(rowsOf(report)[2].slice(0, 4)).toEqual([
      "Total",
      "0.3",
      "0.05",
      "0.25",
    ]);
  });

  test("says under the table that planned hours are for the whole project, not the date range", () => {
    const texts = textsOf(
      buildSummaryReport(input([planned("ana", 10)], [])).content,
    );

    expect(texts.join(" ")).toMatch(
      /Planned hours are set for the whole project, not for this date range\./,
    );
  });

  test("says in the note that Diff. (range) subtracts only the hours logged in the range", () => {
    const texts = textsOf(
      buildSummaryReport(input([planned("ana", 10)], [])).content,
    );

    expect(texts.join(" ")).toMatch(
      /Diff\. \(range\) is planned hours minus the hours logged in this date range only/,
    );
    expect(texts.join(" ")).toMatch(/The Planned and Diff\. \(range\) totals/);
  });

  // Found by mutation testing (#47): the end of the note was not checked.
  test("says in the note that the totals count only contributors with planned hours set", () => {
    const texts = textsOf(
      buildSummaryReport(input([planned("ana", 10)], [])).content,
    );

    expect(texts.join(" ")).toMatch(
      /totals count only contributors with planned hours set\./,
    );
  });

  test("does not add the note when there is no table", () => {
    const texts = textsOf(
      buildSummaryReport(input([overseer("olga")], [])).content,
    );

    expect(texts.join(" ")).not.toMatch(/Planned hours/);
  });
});

describe("buildSummaryReport: the heading", () => {
  test("names the report, the project and the day it was generated", () => {
    const texts = textsOf(
      buildSummaryReport(input([contributor("ana")], [])).content,
    );

    expect(texts).toContain("Summary report");
    expect(texts).toContain("Capstone");
    expect(texts).toContain("Generated on 2026-12-05");
  });

  test.each<[DateRange, string]>([
    [{}, "All dates"],
    [{ from: "2026-11-01" }, "From 2026-11-01"],
    [{ to: "2026-11-30" }, "Up to 2026-11-30"],
    [{ from: "2026-11-01", to: "2026-11-30" }, "2026-11-01 to 2026-11-30"],
  ])("describes the date range %j as %s", (range, label) => {
    const texts = textsOf(
      buildSummaryReport(input([contributor("ana")], [], range)).content,
    );

    expect(texts).toContain(label);
  });

  test("sets the document title for the PDF's properties", () => {
    const report = buildSummaryReport(input([contributor("ana")], []));

    expect(report.info?.title).toBe("Capstone: summary report");
  });
});

describe("buildSummaryReport: a plain object", () => {
  test("survives a JSON round trip unchanged, so nothing in it needs rendering", () => {
    const report = buildSummaryReport(
      input([contributor("ana")], [entry("ana", "2026-11-10", 2)]),
    );

    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });
});

// A removed contributor's hours still count, marked "(removed)" (#81).
describe("buildSummaryReport: a removed contributor", () => {
  test("their row is kept, marked (removed), and their hours count", () => {
    const rita: ReportMember = { ...contributor("rita"), removed: true };
    const report = buildSummaryReport(
      input(
        [contributor("ana"), rita],
        [entry("ana", "2026-11-10", 3), entry("rita", "2026-11-11", 1)],
      ),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "Not set", "3", "Not set", "75%", "1"],
      ["rita@example.com (removed)", "Not set", "1", "Not set", "25%", "1"],
      ["Total", "Not set", "4", "Not set", "100%", "2"],
    ]);
  });

  // #115: planned hours stay on a removed contributor's row, and count in
  // the totals, as their logged hours do.
  test("their planned hours and difference still show, and count in the totals", () => {
    const rita: ReportMember = {
      ...contributor("rita"),
      removed: true,
      plannedHours: 5,
    };
    const report = buildSummaryReport(
      input(
        [{ ...contributor("ana"), plannedHours: 4 }, rita],
        [entry("ana", "2026-11-10", 3), entry("rita", "2026-11-11", 1)],
      ),
    );

    expect(rowsOf(report)).toEqual([
      ["ana@example.com", "4", "3", "1", "75%", "1"],
      ["rita@example.com (removed)", "5", "1", "4", "25%", "1"],
      ["Total", "9", "4", "5", "100%", "2"],
    ]);
  });
});

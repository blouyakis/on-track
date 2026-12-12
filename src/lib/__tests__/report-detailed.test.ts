import { describe, expect, test } from "vitest";
import {
  buildDetailedReport,
  type ReportEntry,
  type ReportInput,
  type ReportMember,
} from "@/lib/report-document";
import type { DateRange } from "@/lib/contribution-summary";
import { ENTRY_TYPE_LABELS, ENTRY_TYPES } from "@/lib/entry-types";
import { linksOf, textsOf } from "./report-test-helpers";

const members: ReportMember[] = [
  { userId: "ana", email: "ana@example.com", role: "contributor" },
  { userId: "ben", email: "ben@example.com", role: "contributor" },
  { userId: "olga", email: "olga@example.com", role: "overseer" },
];

const entry = (
  id: string,
  overrides: Partial<ReportEntry> = {},
): ReportEntry => ({
  id,
  author_id: "ana",
  entry_date: "2026-11-10",
  hours: 1,
  type: "work",
  details: `Details of ${id}`,
  link: null,
  attendees: null,
  decisions: null,
  action_items: null,
  created_at: "2026-11-10T12:00:00Z",
  ...overrides,
});

const input = (entries: ReportEntry[], range: DateRange = {}): ReportInput => ({
  projectName: "Capstone",
  generatedOn: "2026-12-05",
  range,
  members,
  entries,
});

const textOf = (entries: ReportEntry[], range: DateRange = {}): string[] =>
  textsOf(buildDetailedReport(input(entries, range)).content);

const joinedTextOf = (entries: ReportEntry[]): string =>
  textOf(entries).join("");

// Which entries the report lists, in order, found by their details.
const listedIds = (entries: ReportEntry[], range: DateRange = {}): string[] =>
  textOf(entries, range)
    .filter((text) => text.startsWith("Details of "))
    .map((text) => text.slice("Details of ".length));

describe("buildDetailedReport: which entries", () => {
  test("lists every entry in the range, including the start and end dates", () => {
    const entries = [
      entry("before", { entry_date: "2026-10-31" }),
      entry("first", { entry_date: "2026-11-01" }),
      entry("middle", { entry_date: "2026-11-15" }),
      entry("last", { entry_date: "2026-11-30" }),
      entry("after", { entry_date: "2026-12-01" }),
    ];

    expect(
      listedIds(entries, { from: "2026-11-01", to: "2026-11-30" }),
    ).toEqual(["last", "middle", "first"]);
  });

  test("lists every entry when no range is given", () => {
    expect(
      listedIds([
        entry("a", { entry_date: "2025-01-01" }),
        entry("b", { entry_date: "2026-11-10" }),
      ]),
    ).toEqual(["b", "a"]);
  });

  test("lists entries newest first, and by when they were logged on the same day", () => {
    const entries = [
      entry("old", { entry_date: "2026-11-01" }),
      entry("same-day-early", {
        entry_date: "2026-11-20",
        created_at: "2026-11-20T09:00:00Z",
      }),
      entry("same-day-late", {
        entry_date: "2026-11-20",
        created_at: "2026-11-20T17:00:00Z",
      }),
      entry("middle", { entry_date: "2026-11-10" }),
    ];

    expect(listedIds(entries)).toEqual([
      "same-day-late",
      "same-day-early",
      "middle",
      "old",
    ]);
  });

  test("says so when there are no entries", () => {
    const texts = textOf([]);

    expect(texts).toContain("No entries in this date range.");
    expect(listedIds([])).toEqual([]);
  });

  test("says so when every entry is outside the range", () => {
    const range = { from: "2026-11-01", to: "2026-11-30" };
    const entries = [entry("a", { entry_date: "2026-10-01" })];

    expect(textOf(entries, range)).toContain("No entries in this date range.");
    expect(listedIds(entries, range)).toEqual([]);
  });

  test("keeps an entry whose author is not in members, as an unknown member", () => {
    const texts = textOf([entry("a", { author_id: "ghost" })]);

    expect(texts).toContain("2026-11-10 · Unknown member · Work · 1 h");
    expect(texts).toContain("Details of a");
  });
});

describe("buildDetailedReport: each entry", () => {
  test("shows the date, who logged it, the type, the hours and the details", () => {
    const texts = textOf([
      entry("a", { author_id: "ben", hours: 2.5, type: "review" }),
    ]);

    expect(texts).toContain("2026-11-10 · ben@example.com · Review · 2.5 h");
    expect(texts).toContain("Details of a");
  });

  test.each(ENTRY_TYPES)("shows the type %s by its label", (type) => {
    expect(textOf([entry("a", { type })])).toContain(
      `2026-11-10 · ana@example.com · ${ENTRY_TYPE_LABELS[type]} · 1 h`,
    );
  });

  test("shows hours without floating-point noise", () => {
    expect(textOf([entry("a", { hours: 0.1 + 0.2 })])).toContain(
      "2026-11-10 · ana@example.com · Work · 0.3 h",
    );
  });

  test("shows a meeting's attendees, decisions and action items", () => {
    const text = joinedTextOf([
      entry("a", {
        type: "meeting",
        attendees: "Ana, Ben",
        decisions: "Ship on Friday",
        action_items: "Ben writes the tests",
      }),
    ]);

    expect(text).toContain("Attendees: Ana, Ben");
    expect(text).toContain("Decisions: Ship on Friday");
    expect(text).toContain("Action items: Ben writes the tests");
  });

  test("leaves out a meeting field that is empty", () => {
    const text = joinedTextOf([
      entry("a", { type: "standup", attendees: "Ana", decisions: null }),
    ]);

    expect(text).toContain("Attendees: Ana");
    expect(text).not.toContain("Decisions:");
    expect(text).not.toContain("Action items:");
  });

  // Found by mutation testing (#47).
  test("leaves out the attendees when a meeting has none", () => {
    const text = joinedTextOf([
      entry("a", { type: "meeting", attendees: null, decisions: "Ship it" }),
    ]);

    expect(text).not.toContain("Attendees:");
    expect(text).toContain("Decisions: Ship it");
  });

  test("does not show meeting fields on a type that does not record them", () => {
    const text = joinedTextOf([
      entry("a", { type: "work", attendees: "Ana", decisions: "Something" }),
    ]);

    expect(text).not.toContain("Attendees:");
    expect(text).not.toContain("Decisions:");
  });

  test.each(["https://github.com/x/y/pull/1", "http://example.com/notes"])(
    "makes the link %s clickable",
    (link) => {
      const report = buildDetailedReport(input([entry("a", { link })]));

      expect(linksOf(report.content)).toEqual([link]);
      expect(textsOf(report.content).join("")).toContain(`Link: ${link}`);
    },
  );

  test.each(["javascript:alert(1)", "ftp://example.com/file", "example.com"])(
    "shows the link %s as plain text only",
    (link) => {
      const report = buildDetailedReport(input([entry("a", { link })]));

      expect(linksOf(report.content)).toEqual([]);
      expect(textsOf(report.content).join("")).toContain(`Link: ${link}`);
    },
  );

  // Found by mutation testing (#47): the address must start the link, not
  // just appear in it.
  test("shows a link that only contains a web address as plain text", () => {
    const link = "see https://example.com/notes";
    const report = buildDetailedReport(input([entry("a", { link })]));

    expect(linksOf(report.content)).toEqual([]);
    expect(textsOf(report.content).join("")).toContain(`Link: ${link}`);
  });

  test("shows no link line when the entry has no link", () => {
    expect(joinedTextOf([entry("a")])).not.toContain("Link:");
  });

  test.each(["HTTPS://example.com/notes", "Http://example.com/notes"])(
    "makes the link %s clickable whatever the case of its scheme, as the log does",
    (link) => {
      const report = buildDetailedReport(input([entry("a", { link })]));

      expect(linksOf(report.content)).toEqual([link]);
    },
  );

  test.each(["", "   ", "\t\n"])(
    "shows no link line for a blank link %j",
    (link) => {
      expect(joinedTextOf([entry("a", { link })])).not.toContain("Link:");
    },
  );

  test("trims spaces around a link", () => {
    const report = buildDetailedReport(
      input([entry("a", { link: "  https://example.com  " })]),
    );

    expect(linksOf(report.content)).toEqual(["https://example.com"]);
    expect(textsOf(report.content).join("")).toContain(
      "Link: https://example.com",
    );
  });
});

describe("buildDetailedReport: the heading", () => {
  test("names the report, the project, the range and the day it was generated", () => {
    const texts = textOf([], { from: "2026-11-01", to: "2026-11-30" });

    expect(texts).toContain("Detailed report");
    expect(texts).toContain("Capstone");
    expect(texts).toContain("2026-11-01 to 2026-11-30");
    expect(texts).toContain("Generated on 2026-12-05");
  });

  test("sets the document title for the PDF's properties", () => {
    expect(buildDetailedReport(input([])).info?.title).toBe(
      "Capstone: detailed report",
    );
  });

  test("survives a JSON round trip unchanged, so nothing in it needs rendering", () => {
    const report = buildDetailedReport(
      input([
        entry("a", { type: "meeting", attendees: "Ana", link: "https://x.y" }),
      ]),
    );

    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });
});

describe("buildDetailedReport: long entries", () => {
  test("lets an entry break across pages, so a long one is not cut off", () => {
    const report = buildDetailedReport(
      input([
        entry("long", {
          type: "meeting",
          details: "Long details. ".repeat(500),
          decisions: "A decision. ".repeat(500),
        }),
      ]),
    );

    expect(JSON.stringify(report.content)).not.toContain('"unbreakable"');
  });
});

// A removed contributor's entries stay in the report, marked "(removed)"
// (#81).
describe("buildDetailedReport: a removed contributor", () => {
  test("their entries are listed with the author marked (removed)", () => {
    const report = buildDetailedReport({
      ...input([entry("r1", { author_id: "rita" })]),
      members: [
        ...members,
        {
          userId: "rita",
          email: "rita@example.com",
          role: "contributor",
          removed: true,
        },
      ],
    });
    const text = textsOf(report.content).join("");

    expect(text).toContain("rita@example.com (removed)");
    expect(text).toContain("Details of r1");
  });
});

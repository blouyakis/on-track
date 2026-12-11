import type {
  Content,
  ContentText,
  CustomTableLayout,
  TableCell,
  TableCellProperties,
  TDocumentDefinitions,
} from "pdfmake/interfaces";
import {
  summarizeContributions,
  type DateRange,
  type SummaryEntry,
} from "./contribution-summary";
import { filterEntries } from "./entry-filters";
import { LOGO_SVG } from "./logo";
import { memberLabel } from "./member-label";
import {
  ENTRY_TYPE_LABELS,
  isEntryType,
  isMeetingStyleType,
} from "./entry-types";
import { sortNewestFirst } from "./sort-entries";

// One member of the project, as `project_members()` returns it. Pass every
// membership: the reports pick the contributors out themselves.
export type ReportMember = {
  userId: string;
  email: string;
  role: string;
  // True for a removed contributor (#81): their entries still count, and
  // they are named "email (removed)".
  removed?: boolean;
  // The contributor's planned hours for the whole project, as the dashboard
  // shows them. Missing or null when the overseer has not set them.
  plannedHours?: number | null;
};

// One entry row, with the columns the project page already reads.
export type ReportEntry = {
  id: string;
  author_id: string;
  // ISO date, YYYY-MM-DD.
  entry_date: string;
  hours: number;
  type: string;
  details: string;
  link: string | null;
  attendees: string | null;
  decisions: string | null;
  action_items: string | null;
  // ISO timestamp.
  created_at: string;
};

export type ReportInput = {
  projectName: string;
  // ISO date, YYYY-MM-DD. Passed in so the document does not read the clock.
  generatedOn: string;
  range: DateRange;
  members: readonly ReportMember[];
  entries: readonly ReportEntry[];
};

// Hours as the log shows them: up to two decimals, no trailing zeros.
const formatHours = (hours: number): string => String(Number(hours.toFixed(2)));

function describeRange(range: DateRange): string {
  if (range.from !== undefined && range.to !== undefined) {
    return `${range.from} to ${range.to}`;
  }
  if (range.from !== undefined) return `From ${range.from}`;
  if (range.to !== undefined) return `Up to ${range.to}`;
  return "All dates";
}

// The OnTrack logo with "OnTrack" beside it, as the app header shows them
// (#120, #131). The 3pt top margin centres the 26pt logo on the 22pt
// name's capital letters, measured on a rendered PDF. A function, not a
// constant: pdfmake changes the nodes it renders, so each document gets
// its own.
function brandLine(): Content {
  return {
    columns: [
      { svg: LOGO_SVG, width: 26, height: 26, margin: [0, 3, 0, 0] },
      { text: "OnTrack", style: "title", width: "*", margin: [0, 2, 0, 0] },
    ],
    columnGap: 8,
  };
}

// A4 in points. The page size is fixed so the border and the divider can be
// plain shapes: a function would not survive the JSON round trip the tests
// require.
const PAGE = { width: 595.28, height: 841.89 };
const PAGE_MARGIN = 56;
const BORDER_INSET = 24;
const TEXT_WIDTH = PAGE.width - 2 * PAGE_MARGIN;

// Inter (SIL Open Font License, public/fonts/Inter-LICENSE.txt). The files
// are served by the app and fetched by the loader on the first download, so
// they add nothing to the page bundles. There is no semibold italic file:
// nothing in the reports is bold and italic, so it reuses the semibold.
export const REPORT_FONT = "Inter";
export const REPORT_FONT_FILES = {
  normal: "/fonts/Inter-Regular.ttf",
  bold: "/fonts/Inter-SemiBold.ttf",
  italics: "/fonts/Inter-Italic.ttf",
  bolditalics: "/fonts/Inter-SemiBold.ttf",
} as const;

const MUTED = "#6b7280";
const RULE = "#e5e7eb";

// The summary table's lines. A layout needs functions, which would not
// survive the JSON round trip, so the table names it and the loader
// registers this object with pdfmake. Light gray rules only: none above the
// shaded header or below the total, a slightly darker one above the total,
// and no vertical lines, so the header's fill is one unbroken band.
export const REPORT_TABLE_LAYOUT = "ontrackTable";
export const REPORT_TABLE_LAYOUTS: Record<string, CustomTableLayout> = {
  [REPORT_TABLE_LAYOUT]: {
    hLineWidth: (i, node) => {
      const last = node.table.body.length;
      if (i === 0 || i === last) return 0;
      return i === 1 || i === last - 1 ? 0.75 : 0.5;
    },
    hLineColor: (i, node) => {
      if (i === 1) return "#d1d5db";
      return i === node.table.body.length - 1 ? "#9ca3af" : RULE;
    },
    vLineWidth: () => 0,
    paddingLeft: () => 8,
    paddingRight: () => 8,
    paddingTop: () => 6,
    paddingBottom: () => 6,
  },
};

function heading(title: string, input: ReportInput): Content[] {
  return [
    brandLine(),
    { text: [title, " · ", input.projectName], style: "project" },
    { text: describeRange(input.range), style: "meta" },
    { text: `Generated on ${input.generatedOn}`, style: "meta" },
    {
      canvas: [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: TEXT_WIDTH,
          y2: 0,
          lineWidth: 0.75,
          lineColor: RULE,
        },
      ],
      margin: [0, 12, 0, 4],
    },
  ];
}

const styles: TDocumentDefinitions["styles"] = {
  title: { fontSize: 22, bold: true, margin: [0, 0, 0, 2] },
  project: { fontSize: 14, margin: [0, 2, 0, 6] },
  meta: { fontSize: 9.5, color: MUTED, lineHeight: 1.2 },
  tableHeader: { fontSize: 10 },
  label: { bold: true, color: MUTED },
  note: { fontSize: 9, color: MUTED, margin: [0, 10, 0, 0] },
  empty: { italics: true, color: MUTED, margin: [0, 16, 0, 0] },
};

// What both reports share: the page, its border and the body text.
function page(title: string, content: Content[]): TDocumentDefinitions {
  return {
    info: { title },
    pageSize: "A4",
    pageMargins: [PAGE_MARGIN, PAGE_MARGIN, PAGE_MARGIN, PAGE_MARGIN],
    background: {
      canvas: [
        {
          type: "rect",
          x: BORDER_INSET,
          y: BORDER_INSET,
          w: PAGE.width - 2 * BORDER_INSET,
          h: PAGE.height - 2 * BORDER_INSET,
          lineWidth: 0.75,
          lineColor: "#9ca3af",
        },
      ],
    },
    content,
    styles,
    defaultStyle: { font: REPORT_FONT, fontSize: 10.5, lineHeight: 1.3 },
  };
}

/**
 * Totals per contributor for the date range: logged hours, share of the total
 * and number of entries, then a total row. Built on summarizeContributions,
 * so its rules (inclusive range, shares summing to 100 or all 0, authors
 * outside `members` ignored) carry over.
 */
export function buildSummaryReport(input: ReportInput): TDocumentDefinitions {
  const contributors = input.members.filter((m) => m.role === "contributor");
  const emails = new Map(contributors.map((m) => [m.userId, memberLabel(m)]));

  const entries: SummaryEntry[] = [];
  for (const entry of input.entries) {
    if (!isEntryType(entry.type)) continue;
    entries.push({
      authorId: entry.author_id,
      entryDate: entry.entry_date,
      hours: entry.hours,
      type: entry.type,
    });
  }

  const summary = summarizeContributions(
    contributors.map((m) => ({
      userId: m.userId,
      plannedHours: m.plannedHours ?? null,
    })),
    entries,
    input.range,
  );

  const content: Content[] = heading("Summary report", input);

  if (summary.contributors.length === 0) {
    content.push({
      text: "This project has no contributors yet.",
      style: "empty",
    });
  } else {
    const entryCount = (counts: Record<string, number>): number =>
      Object.values(counts).reduce((a, b) => a + b, 0);
    type CellStyle = Omit<ContentText & TableCellProperties, "text">;
    const cell = (text: string, extra: CellStyle = {}): TableCell => ({
      text,
      ...extra,
    });
    const number = (text: string, extra: CellStyle = {}): TableCell =>
      cell(text, { alignment: "right", ...extra });

    // The header row is shaded, with smaller bold text.
    const header: CellStyle = {
      style: "tableHeader",
      bold: true,
      fillColor: "#f3f4f6",
    };

    // Planned hours and the difference read as the dashboard shows them:
    // planned minus logged, negative when over plan, Not set when unset.
    const orNotSet = (hours: number | null): string =>
      hours === null ? "Not set" : formatHours(hours);

    const rows = summary.contributors.map((c) => [
      cell(emails.get(c.userId) ?? c.userId),
      number(orNotSet(c.plannedHours)),
      number(formatHours(c.loggedHours)),
      number(orNotSet(c.difference)),
      number(`${c.sharePercent}%`),
      number(String(entryCount(c.countsByType))),
    ]);
    // The planned and difference totals count only the contributors with
    // planned hours, summed in hundredths so they do not drift.
    const withPlan = summary.contributors.filter(
      (c) => c.plannedHours !== null,
    );
    const sumHours = (values: number[]): number | null =>
      withPlan.length === 0
        ? null
        : values.reduce((sum, h) => sum + Math.round(h * 100), 0) / 100;
    const totalPlanned = sumHours(withPlan.map((c) => c.plannedHours ?? 0));
    const totalDifference = sumHours(withPlan.map((c) => c.difference ?? 0));
    const totalEntries = summary.contributors.reduce(
      (sum, c) => sum + entryCount(c.countsByType),
      0,
    );
    const totalShare = summary.totalLoggedHours > 0 ? "100%" : "0%";

    content.push({
      margin: [0, 16, 0, 0],
      layout: REPORT_TABLE_LAYOUT,
      table: {
        headerRows: 1,
        widths: ["*", "auto", "auto", "auto", "auto", "auto"],
        body: [
          [
            cell("Contributor", header),
            number("Planned", header),
            number("Logged", header),
            number("Diff. (range)", header),
            number("Share", header),
            number("Entries", header),
          ],
          ...rows,
          [
            cell("Total", { bold: true }),
            number(orNotSet(totalPlanned), { bold: true }),
            number(formatHours(summary.totalLoggedHours), { bold: true }),
            number(orNotSet(totalDifference), { bold: true }),
            number(totalShare, { bold: true }),
            number(String(totalEntries), { bold: true }),
          ],
        ],
      },
    });
    content.push({
      text:
        "Planned hours are set for the whole project, not for this date " +
        "range. Diff. (range) is planned hours minus the hours logged in " +
        "this date range only; a negative number means more was logged " +
        "than planned. The Planned and Diff. (range) totals count only " +
        "contributors with planned hours set.",
      style: "note",
    });
  }

  return page(`${input.projectName}: summary report`, content);
}

// A link becomes clickable only when it is a web address (CLAUDE.md, A03).
// The scheme is matched in any case, as the project log does.
const isWebLink = (link: string): boolean => /^https?:\/\//i.test(link);

function labelled(label: string, value: string): Content {
  return { text: [{ text: `${label}: `, style: "label" }, value] };
}

// A light rule between entries, never above the first.
const separator: Content = {
  canvas: [
    {
      type: "line",
      x1: 0,
      y1: 0,
      x2: TEXT_WIDTH,
      y2: 0,
      lineWidth: 0.5,
      lineColor: RULE,
    },
  ],
  margin: [0, 0, 0, 14],
};

function entryContent(
  entry: ReportEntry,
  author: string,
  first: boolean,
): Content {
  const typeLabel = isEntryType(entry.type)
    ? ENTRY_TYPE_LABELS[entry.type]
    : entry.type;
  const lines: Content[] = [
    {
      text: `${entry.entry_date} · ${author} · ${typeLabel} · ${formatHours(entry.hours)} h`,
      bold: true,
      fontSize: 11,
      margin: [0, 0, 0, 2],
    },
    entry.details,
  ];

  // Blank links can only come from rows saved before validation; skip them.
  const link = entry.link?.trim() ?? "";
  if (link !== "") {
    lines.push({
      text: [
        { text: "Link: ", style: "label" },
        isWebLink(link) ? { text: link, link, color: "#1d4ed8" } : link,
      ],
    });
  }

  if (isEntryType(entry.type) && isMeetingStyleType(entry.type)) {
    if (entry.attendees) lines.push(labelled("Attendees", entry.attendees));
    if (entry.decisions) lines.push(labelled("Decisions", entry.decisions));
    if (entry.action_items) {
      lines.push(labelled("Action items", entry.action_items));
    }
  }

  return {
    stack: first ? lines : [separator, ...lines],
    margin: [0, 14, 0, 0],
  };
}

/**
 * Every entry in the date range (bounds inclusive, each optional), newest
 * first like the project log. An entry whose author is not in `members` is
 * still listed, as an unknown member.
 */
export function buildDetailedReport(input: ReportInput): TDocumentDefinitions {
  const emails = new Map(input.members.map((m) => [m.userId, memberLabel(m)]));
  const entries = sortNewestFirst(filterEntries(input.entries, input.range));

  const content: Content[] = heading("Detailed report", input);

  if (entries.length === 0) {
    content.push({ text: "No entries in this date range.", style: "empty" });
  } else {
    entries.forEach((entry, index) => {
      content.push(
        entryContent(
          entry,
          emails.get(entry.author_id) ?? "Unknown member",
          index === 0,
        ),
      );
    });
  }

  return page(`${input.projectName}: detailed report`, content);
}

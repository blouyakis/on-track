import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import {
  summarizeContributions,
  type DateRange,
  type SummaryEntry,
} from "./contribution-summary";
import { filterEntries } from "./entry-filters";
import { LOGO_SVG } from "./logo";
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
  // Set by #81 for a removed contributor; their entries still count.
  removed?: boolean;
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

// The report title with the OnTrack logo to its left (#120).
function titleWithLogo(title: string): Content {
  return {
    columns: [
      { svg: LOGO_SVG, width: 26, height: 26 },
      { text: title, style: "title", width: "*", margin: [0, 2, 0, 0] },
    ],
    columnGap: 8,
  };
}

function heading(title: string, input: ReportInput): Content[] {
  return [
    titleWithLogo(title),
    { text: input.projectName, style: "project" },
    { text: describeRange(input.range), style: "meta" },
    { text: `Generated on ${input.generatedOn}`, style: "meta" },
  ];
}

const styles: TDocumentDefinitions["styles"] = {
  title: { fontSize: 18, bold: true },
  project: { fontSize: 14, margin: [0, 4, 0, 0] },
  meta: { fontSize: 10, color: "#555555" },
  tableHeader: { bold: true },
  empty: { italics: true, margin: [0, 16, 0, 0] },
};

/**
 * Totals per contributor for the date range: logged hours, share of the total
 * and number of entries, then a total row. Built on summarizeContributions,
 * so its rules (inclusive range, shares summing to 100 or all 0, authors
 * outside `members` ignored) carry over.
 */
export function buildSummaryReport(input: ReportInput): TDocumentDefinitions {
  const contributors = input.members.filter((m) => m.role === "contributor");
  const emails = new Map(contributors.map((m) => [m.userId, m.email]));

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
    contributors.map((m) => ({ userId: m.userId, plannedHours: null })),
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
    const rows = summary.contributors.map((c) => [
      emails.get(c.userId) ?? c.userId,
      formatHours(c.loggedHours),
      `${c.sharePercent}%`,
      String(entryCount(c.countsByType)),
    ]);
    const totalEntries = summary.contributors.reduce(
      (sum, c) => sum + entryCount(c.countsByType),
      0,
    );
    const totalShare = summary.totalLoggedHours > 0 ? "100%" : "0%";

    content.push({
      margin: [0, 16, 0, 0],
      table: {
        headerRows: 1,
        widths: ["*", "auto", "auto", "auto"],
        body: [
          ["Contributor", "Logged hours", "Share", "Entries"].map((text) => ({
            text,
            style: "tableHeader",
          })),
          ...rows,
          [
            { text: "Total", bold: true },
            { text: formatHours(summary.totalLoggedHours), bold: true },
            { text: totalShare, bold: true },
            { text: String(totalEntries), bold: true },
          ],
        ],
      },
    });
  }

  return {
    info: { title: `${input.projectName}: summary report` },
    content,
    styles,
    defaultStyle: { fontSize: 11 },
  };
}

// A link becomes clickable only when it is a web address (CLAUDE.md, A03).
// The scheme is matched in any case, as the project log does.
const isWebLink = (link: string): boolean => /^https?:\/\//i.test(link);

function labelled(label: string, value: string): Content {
  return { text: [{ text: `${label}: `, bold: true }, value] };
}

function entryContent(entry: ReportEntry, author: string): Content {
  const typeLabel = isEntryType(entry.type)
    ? ENTRY_TYPE_LABELS[entry.type]
    : entry.type;
  const lines: Content[] = [
    {
      text: `${entry.entry_date} · ${author} · ${typeLabel} · ${formatHours(entry.hours)} h`,
      bold: true,
    },
    entry.details,
  ];

  // Blank links can only come from rows saved before validation; skip them.
  const link = entry.link?.trim() ?? "";
  if (link !== "") {
    lines.push({
      text: [
        { text: "Link: ", bold: true },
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

  return { stack: lines, margin: [0, 12, 0, 0] };
}

/**
 * Every entry in the date range (bounds inclusive, each optional), newest
 * first like the project log. An entry whose author is not in `members` is
 * still listed, as an unknown member.
 */
export function buildDetailedReport(input: ReportInput): TDocumentDefinitions {
  const emails = new Map(input.members.map((m) => [m.userId, m.email]));
  const entries = sortNewestFirst(filterEntries(input.entries, input.range));

  const content: Content[] = heading("Detailed report", input);

  if (entries.length === 0) {
    content.push({ text: "No entries in this date range.", style: "empty" });
  } else {
    for (const entry of entries) {
      content.push(
        entryContent(entry, emails.get(entry.author_id) ?? "Unknown member"),
      );
    }
  }

  return {
    info: { title: `${input.projectName}: detailed report` },
    content,
    styles,
    defaultStyle: { fontSize: 11 },
  };
}

import type { DateRange } from "./contribution-summary";

export type ReportKind = "summary" | "detailed";

// Lower-case letters and digits joined by single dashes. A name with none of
// those (blank, or written in another script) becomes "project".
function slug(name: string): string {
  const slugged = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slugged === "" ? "project" : slugged;
}

function rangePart(range: DateRange): string {
  if (range.from === undefined && range.to === undefined) return "all-dates";
  return `${range.from ?? "start"}-to-${range.to ?? "today"}`;
}

// A safe file name for a downloaded report, for example
// ontrack-capstone-summary-2026-11-01-to-2026-11-30.pdf.
export function reportFileName(
  projectName: string,
  kind: ReportKind,
  range: DateRange,
): string {
  return `ontrack-${slug(projectName)}-${kind}-${rangePart(range)}.pdf`;
}

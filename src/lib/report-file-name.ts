import type { DateRange } from "./contribution-summary";

export type ReportKind = "summary" | "detailed";

// Lower-case letters and digits joined by single dashes. Accents are dropped
// first, so "Équipe" keeps its letters as "equipe". A name with no Latin
// letters or digits left (blank, or written in another script) becomes
// "project".
function slug(name: string): string {
  const slugged = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slugged === "" ? "project" : slugged;
}

// An open end is written as the day the report was made, so the name still
// says what it covers when the file is opened later.
function rangePart(range: DateRange, generatedOn: string): string {
  if (range.from === undefined && range.to === undefined) return "all-dates";
  return `${range.from ?? "start"}-to-${range.to ?? generatedOn}`;
}

// A safe file name for a downloaded report, for example
// ontrack-capstone-summary-2026-11-01-to-2026-11-30.pdf.
export function reportFileName(
  projectName: string,
  kind: ReportKind,
  range: DateRange,
  // ISO date, YYYY-MM-DD: the day the report was made.
  generatedOn: string,
): string {
  return `ontrack-${slug(projectName)}-${kind}-${rangePart(range, generatedOn)}.pdf`;
}

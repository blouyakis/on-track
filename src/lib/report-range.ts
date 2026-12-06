import type { DateRange } from "./contribution-summary";
import { isIsoDate } from "./iso-date";

export type ReportRangeField = "from" | "to";

export type ReportRangeError = {
  field: ReportRangeField;
  message: string;
};

export type ParsedReportRange = {
  // The bounds to apply. A blank or rejected date leaves that side open.
  range: DateRange;
  // In form order: from, then to.
  errors: ReportRangeError[];
};

// Checks the date range typed into the report form. Both ends are optional:
// a blank date means no bound on that side. A date in the future is allowed,
// since no entry can be dated after today anyway.
export function parseReportRange(input: {
  from: string;
  to: string;
}): ParsedReportRange {
  const from = input.from.trim();
  const to = input.to.trim();
  const fromIsValid = from !== "" && isIsoDate(from);
  const toIsValid = to !== "" && isIsoDate(to);

  if (fromIsValid && toIsValid && from > to) {
    return {
      range: {},
      errors: [
        {
          field: "from",
          message: "The start date must be on or before the end date.",
        },
      ],
    };
  }

  const range: DateRange = {};
  const errors: ReportRangeError[] = [];

  if (fromIsValid) range.from = from;
  else if (from !== "")
    errors.push({ field: "from", message: "Enter a valid date." });

  if (toIsValid) range.to = to;
  else if (to !== "")
    errors.push({ field: "to", message: "Enter a valid date." });

  return { range, errors };
}

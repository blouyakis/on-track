import { isEntryType, type EntryType } from "./entry-types";

// The filters of the project log. A filter that is not set lets every entry
// through.
export type EntryFilters = {
  // The user id of the contributor who logged the entry.
  contributorId?: string;
  type?: EntryType;
  // ISO dates, YYYY-MM-DD. Both ends of the range are included.
  from?: string;
  to?: string;
};

// The columns of an entry row that the filters read.
export type FilterableEntry = {
  author_id: string;
  type: string;
  // ISO date, YYYY-MM-DD.
  entry_date: string;
};

// Keeps the entries that match every filter that is set, in the order they
// were given.
export function filterEntries<T extends FilterableEntry>(
  entries: readonly T[],
  filters: EntryFilters,
): T[] {
  const { contributorId, type, from, to } = filters;

  return entries.filter((entry) => {
    if (contributorId !== undefined && entry.author_id !== contributorId) {
      return false;
    }
    if (type !== undefined && entry.type !== type) return false;
    if (from !== undefined && entry.entry_date < from) return false;
    if (to !== undefined && entry.entry_date > to) return false;
    return true;
  });
}

// The names of the filter form's fields, which are also the names of the
// parameters in the URL.
export type EntryFilterField = "contributor" | "type" | "from" | "to";

export type EntryFilterError = {
  field: EntryFilterField;
  message: string;
};

// A page's search parameters as Next.js passes them: a repeated parameter
// arrives as a list.
export type FilterParams = Readonly<
  Record<string, string | readonly string[] | undefined>
>;

export type ParsedEntryFilters = {
  // The filters to apply. A value that was rejected is left out.
  filters: EntryFilters;
  // In form order: contributor, type, from, to.
  errors: EntryFilterError[];
  // What was sent for each field, trimmed, for the form to show again.
  values: Record<EntryFilterField, string>;
};

// The first value of a parameter, trimmed. "" when it is missing or blank.
function firstValue(params: FilterParams, name: EntryFilterField): string {
  const value = params[name];
  const first = typeof value === "string" ? value : (value?.[0] ?? "");
  return first.trim();
}

// YYYY-MM-DD, and a day that exists: 2026-02-30 is not a date.
function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Checks the filter values from the URL. Anyone can type anything there, so
// the server runs this before it filters. A rejected value is reported and
// not applied; the valid filters still are.
export function parseEntryFilters(
  params: FilterParams,
  options: { contributorIds: readonly string[] },
): ParsedEntryFilters {
  const values = {
    contributor: firstValue(params, "contributor"),
    type: firstValue(params, "type"),
    from: firstValue(params, "from"),
    to: firstValue(params, "to"),
  };
  const filters: EntryFilters = {};
  const errors: EntryFilterError[] = [];

  if (values.contributor !== "") {
    if (options.contributorIds.includes(values.contributor)) {
      filters.contributorId = values.contributor;
    } else {
      errors.push({
        field: "contributor",
        message: "Choose a contributor from the list.",
      });
    }
  }

  if (values.type !== "") {
    if (isEntryType(values.type)) {
      filters.type = values.type;
    } else {
      errors.push({ field: "type", message: "Choose a type from the list." });
    }
  }

  const fromIsValid = values.from !== "" && isIsoDate(values.from);
  const toIsValid = values.to !== "" && isIsoDate(values.to);

  if (fromIsValid && toIsValid && values.from > values.to) {
    errors.push({
      field: "from",
      message: "The start date must be on or before the end date.",
    });
    return { filters, errors, values };
  }

  if (fromIsValid) filters.from = values.from;
  else if (values.from !== "") {
    errors.push({ field: "from", message: "Enter a valid date." });
  }

  if (toIsValid) filters.to = values.to;
  else if (values.to !== "") {
    errors.push({ field: "to", message: "Enter a valid date." });
  }

  return { filters, errors, values };
}

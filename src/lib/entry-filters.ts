import type { EntryType } from "./entry-types";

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

import type { EntryType } from "./entry-types";

// One contributor membership in the project. plannedHours is null when the
// overseer has not set it (memberships.planned_hours is nullable).
export type SummaryMember = {
  userId: string;
  plannedHours: number | null;
};

export type SummaryEntry = {
  authorId: string;
  // ISO date, YYYY-MM-DD.
  entryDate: string;
  hours: number;
  type: EntryType;
};

// ISO dates, YYYY-MM-DD. A missing bound is unbounded on that side.
export type DateRange = {
  from?: string;
  to?: string;
};

export type ContributorSummary = {
  userId: string;
  loggedHours: number;
};

export type ContributionSummary = {
  totalLoggedHours: number;
  contributors: ContributorSummary[];
};

// Hours are stored as numeric(4, 2), so sums are kept in whole hundredths to
// avoid floating-point drift (0.1 + 0.2 must be 0.3).
const toHundredths = (hours: number): number => Math.round(hours * 100);
const fromHundredths = (hundredths: number): number => hundredths / 100;

function inRange(entryDate: string, range: DateRange): boolean {
  if (range.from !== undefined && entryDate < range.from) return false;
  if (range.to !== undefined && entryDate > range.to) return false;
  return true;
}

export function summarizeContributions(
  members: readonly SummaryMember[],
  entries: readonly SummaryEntry[],
  range: DateRange = {},
): ContributionSummary {
  const hundredthsByUser = new Map<string, number>(
    members.map((m) => [m.userId, 0]),
  );

  for (const entry of entries) {
    const current = hundredthsByUser.get(entry.authorId);
    if (current === undefined || !inRange(entry.entryDate, range)) continue;
    hundredthsByUser.set(entry.authorId, current + toHundredths(entry.hours));
  }

  let totalHundredths = 0;
  const contributors = members.map((m) => {
    const hundredths = hundredthsByUser.get(m.userId) ?? 0;
    totalHundredths += hundredths;
    return { userId: m.userId, loggedHours: fromHundredths(hundredths) };
  });

  return { totalLoggedHours: fromHundredths(totalHundredths), contributors };
}

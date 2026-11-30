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
  plannedHours: number | null;
  loggedHours: number;
  // Planned minus logged; negative when over plan, null when planned is unset.
  difference: number | null;
  // Whole percent of the total logged hours.
  sharePercent: number;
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

// Whole-percent shares that add up to exactly 100 (largest-remainder
// method), or all 0 when the total is 0. Works on integer hundredths so the
// remainders compare exactly; ties go to the earlier index.
function sharePercents(hundredths: readonly number[]): number[] {
  const total = hundredths.reduce((a, b) => a + b, 0);
  if (total === 0) return hundredths.map(() => 0);

  const shares = hundredths.map((h) => Math.floor((h * 100) / total));
  const leftover = 100 - shares.reduce((a, b) => a + b, 0);
  const byRemainder = hundredths
    .map((h, index) => ({ index, remainder: (h * 100) % total }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < leftover; i++) shares[byRemainder[i].index] += 1;
  return shares;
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

  const hundredths = members.map((m) => hundredthsByUser.get(m.userId) ?? 0);
  const totalHundredths = hundredths.reduce((a, b) => a + b, 0);
  const shares = sharePercents(hundredths);
  const contributors = members.map((m, i) => ({
    userId: m.userId,
    plannedHours: m.plannedHours,
    loggedHours: fromHundredths(hundredths[i]),
    difference:
      m.plannedHours === null
        ? null
        : fromHundredths(toHundredths(m.plannedHours) - hundredths[i]),
    sharePercent: shares[i],
  }));

  return { totalLoggedHours: fromHundredths(totalHundredths), contributors };
}

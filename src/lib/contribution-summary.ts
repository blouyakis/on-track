import { ENTRY_TYPES, isEntryType, type EntryType } from "./entry-types";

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
  // Every entry type is present, with 0 for types the contributor did not log.
  countsByType: Record<EntryType, number>;
};

export type ContributionSummary = {
  totalLoggedHours: number;
  contributors: ContributorSummary[];
};

// Hours are stored as numeric(4, 2), so sums are kept in whole hundredths to
// avoid floating-point drift (0.1 + 0.2 must be 0.3).
const toHundredths = (hours: number): number => Math.round(hours * 100);
const fromHundredths = (hundredths: number): number => hundredths / 100;

function zeroCounts(): Record<EntryType, number> {
  return Object.fromEntries(ENTRY_TYPES.map((t) => [t, 0])) as Record<
    EntryType,
    number
  >;
}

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

type Tally = { hundredths: number; countsByType: Record<EntryType, number> };

const emptyTally = (): Tally => ({ hundredths: 0, countsByType: zeroCounts() });

/**
 * Per-contributor totals for one project: date range bounds are inclusive and
 * each is optional; shares are whole percents that sum to exactly 100
 * (largest remainder, ties by input order) or all 0; entries by authors not
 * in `members` are ignored for rows and the total. Rows follow `members` order.
 * Pass the project's contributor memberships only, not the overseer's.
 */
export function summarizeContributions(
  members: readonly SummaryMember[],
  entries: readonly SummaryEntry[],
  range: DateRange = {},
): ContributionSummary {
  // One row per user, in `members` order; a user listed more than once keeps
  // only their first membership. Each row owns its tally, so no lookup can miss.
  const tallies = new Map<string, Tally>();
  const rows: { member: SummaryMember; tally: Tally }[] = [];
  for (const member of members) {
    if (tallies.has(member.userId)) continue;
    const tally = emptyTally();
    tallies.set(member.userId, tally);
    rows.push({ member, tally });
  }

  for (const entry of entries) {
    const tally = tallies.get(entry.authorId);
    if (tally === undefined || !inRange(entry.entryDate, range)) continue;
    // The database and entry validation already reject these; skipping them
    // here keeps the shares at 100 and the counts finite whatever the caller.
    if (!(entry.hours > 0) || !isEntryType(entry.type)) continue;
    tally.hundredths += toHundredths(entry.hours);
    tally.countsByType[entry.type] += 1;
  }

  const shares = sharePercents(rows.map((r) => r.tally.hundredths));
  const contributors = rows.map(({ member, tally }, i) => ({
    userId: member.userId,
    plannedHours: member.plannedHours,
    loggedHours: fromHundredths(tally.hundredths),
    difference:
      member.plannedHours === null
        ? null
        : fromHundredths(toHundredths(member.plannedHours) - tally.hundredths),
    sharePercent: shares[i],
    countsByType: { ...tally.countsByType },
  }));
  const totalHundredths = rows.reduce((sum, r) => sum + r.tally.hundredths, 0);

  return { totalLoggedHours: fromHundredths(totalHundredths), contributors };
}

// One entry's author and hours, with no date or type (#137).
export type HoursEntry = {
  authorId: string;
  hours: number;
};

export type ContributorHours = {
  userId: string;
  plannedHours: number | null;
  loggedHours: number;
  // Planned minus logged; null when planned is unset.
  difference: number | null;
};

/**
 * Each contributor's logged hours and planned minus logged, summed over every
 * row given, the same numbers as summarizeContributions with no date range.
 * Rows follow `members` order; a user listed twice keeps their first
 * membership; rows by authors not in `members`, or with hours not above 0,
 * are ignored.
 */
export function contributorHours(
  members: readonly SummaryMember[],
  entries: readonly HoursEntry[],
): ContributorHours[] {
  const tallies = new Map<string, { hundredths: number }>();
  const rows: { member: SummaryMember; tally: { hundredths: number } }[] = [];
  for (const member of members) {
    if (tallies.has(member.userId)) continue;
    const tally = { hundredths: 0 };
    tallies.set(member.userId, tally);
    rows.push({ member, tally });
  }
  for (const entry of entries) {
    const tally = tallies.get(entry.authorId);
    if (tally === undefined || !(entry.hours > 0)) continue;
    tally.hundredths += toHundredths(entry.hours);
  }
  return rows.map(({ member, tally }) => ({
    userId: member.userId,
    plannedHours: member.plannedHours,
    loggedHours: fromHundredths(tally.hundredths),
    difference:
      member.plannedHours === null
        ? null
        : fromHundredths(toHundredths(member.plannedHours) - tally.hundredths),
  }));
}

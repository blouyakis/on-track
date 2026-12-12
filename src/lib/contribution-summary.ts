import { ENTRY_TYPES, isEntryType, type EntryType } from "./entry-types";

// One contributor membership in the project. plannedHours is null when the
// overseer has not set it (memberships.planned_hours is nullable).
export type SummaryMember = {
  userId: string;
  plannedHours: number | null;
};

export type SummaryEntry = HoursEntry & {
  // ISO date, YYYY-MM-DD.
  entryDate: string;
  type: EntryType;
};

// ISO dates, YYYY-MM-DD. A missing bound is unbounded on that side.
export type DateRange = {
  from?: string;
  to?: string;
};

export type ContributorSummary = ContributorHours & {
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

// One entry's author and hours, with no date or type (#137).
export type HoursEntry = {
  authorId: string;
  hours: number;
};

export type ContributorHours = {
  userId: string;
  plannedHours: number | null;
  loggedHours: number;
  // Planned minus logged; negative when over plan, null when planned is unset.
  difference: number | null;
};

type HoursTally = { member: SummaryMember; hundredths: number };

// Whether an entry's hours count. The database and entry validation already
// reject the rest. summarizeContributions counts by type only the entries
// that pass this, so its counts and its hours agree.
const hasHours = (entry: HoursEntry): boolean => entry.hours > 0;

// The one hours sum behind the dashboard and the digest: one tally per user,
// in `members` order, a user listed twice keeping their first membership.
// Rows by authors not in `members`, or without hasHours, add nothing.
function sumHours(
  members: readonly SummaryMember[],
  entries: readonly HoursEntry[],
): HoursTally[] {
  const tallies = new Map<string, HoursTally>();
  for (const member of members) {
    if (!tallies.has(member.userId)) {
      tallies.set(member.userId, { member, hundredths: 0 });
    }
  }
  for (const entry of entries) {
    const tally = tallies.get(entry.authorId);
    if (tally === undefined || !hasHours(entry)) continue;
    tally.hundredths += toHundredths(entry.hours);
  }
  return [...tallies.values()];
}

function toContributorHours({
  member,
  hundredths,
}: HoursTally): ContributorHours {
  return {
    userId: member.userId,
    plannedHours: member.plannedHours,
    loggedHours: fromHundredths(hundredths),
    difference:
      member.plannedHours === null
        ? null
        : fromHundredths(toHundredths(member.plannedHours) - hundredths),
  };
}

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
  // Entries of an unknown type are skipped too, which keeps the counts
  // finite whatever the caller.
  const counted = entries.filter(
    (e) => inRange(e.entryDate, range) && hasHours(e) && isEntryType(e.type),
  );
  const tallies = sumHours(members, counted);

  const rowOf = new Map(tallies.map((t, i) => [t.member.userId, i]));
  const counts = tallies.map(() => zeroCounts());
  for (const entry of counted) {
    const row = rowOf.get(entry.authorId);
    if (row !== undefined) counts[row][entry.type] += 1;
  }

  const shares = sharePercents(tallies.map((t) => t.hundredths));
  const contributors = tallies.map((tally, i) => ({
    ...toContributorHours(tally),
    sharePercent: shares[i],
    countsByType: counts[i],
  }));
  const totalHundredths = tallies.reduce((sum, t) => sum + t.hundredths, 0);

  return { totalLoggedHours: fromHundredths(totalHundredths), contributors };
}

/**
 * Each contributor's logged hours and planned minus logged, summed over every
 * row given, from the same sum as summarizeContributions. It takes no dates
 * or types, so the digest's all-time comparison cannot be narrowed to a range
 * by mistake (#137). Its numbers equal summarizeContributions with no date
 * range for entries of the listed types; summarizeContributions also drops
 * an entry of any other type, which the database does not allow.
 */
export function contributorHours(
  members: readonly SummaryMember[],
  entries: readonly HoursEntry[],
): ContributorHours[] {
  return sumHours(members, entries).map(toContributorHours);
}

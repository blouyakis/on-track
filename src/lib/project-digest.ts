import { summarizeContributions } from "./contribution-summary";
import { ENTRY_TYPE_LABELS, isEntryType } from "./entry-types";
import { memberLabel } from "./member-label";
import { sortNewestFirst } from "./sort-entries";
import {
  toSummaryMembers,
  type PlannedHoursRow,
  type ProjectMemberRow,
} from "./summary-members";

// The project digest (#48, PRD "Project digest"). These functions decide
// what the AI model is given; they take plain data and return plain data.

// Each member can get at most this many digests per project per day. The
// count itself is kept and checked in the database (claim_digest_run).
export const DAILY_DIGEST_LIMIT = 2;

// Recent entries are those dated today or in the 6 days before.
export const DIGEST_WINDOW_DAYS = 7;

// What one run may send to the model, so the cost of a run does not grow
// with a busy week (Barbara's review on #126). The digest says when
// anything was left out or shortened.
export const MAX_DIGEST_ENTRIES = 60;
export const MAX_DETAILS_CHARS = 600;
export const MAX_MEETING_FIELD_CHARS = 300;

// A recent entry row as the server reads it from the entries table. The
// link is not read: the agent never gets links.
export type DigestSourceEntry = {
  author_id: string;
  entry_date: string;
  hours: number;
  type: string;
  details: string;
  attendees: string | null;
  decisions: string | null;
  action_items: string | null;
  created_at: string;
};

// One entry's author and hours, read for all dates to compare logged hours
// with planned hours. Nothing else of an older entry is read (#137).
export type DigestHoursEntry = {
  author_id: string;
  hours: number;
};

// One recent entry as the model gets it. The author is an alias, never an
// email address, and there is no link: the agent does not open links.
export type DigestEntry = {
  date: string;
  author: string;
  authorRemoved: boolean;
  type: string;
  hours: number;
  details: string;
  attendees?: string;
  decisions?: string;
  actionItems?: string;
};

// One contributor's all-time hours, the same numbers as the dashboard.
export type DigestHours = {
  member: string;
  removed: boolean;
  plannedHours: number | null;
  loggedHours: number;
  plannedMinusLogged: number | null;
};

export type DigestName = { alias: string; label: string };

export type DigestInput = {
  window: { from: string; to: string };
  entries: DigestEntry[];
  hours: DigestHours[];
  // How many entries are in the window, before the cap.
  recentCount: number;
  // Recent entries left out by the cap (the oldest ones).
  omittedCount: number;
  // Sent entries with at least one field shortened.
  shortenedCount: number;
  // Alias to name, used only on the server to put names back in the digest.
  // It is not part of what the model is sent.
  names: DigestName[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(isoDate: string, days: number): string {
  const time = Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS;
  return new Date(time).toISOString().slice(0, 10);
}

/** Today and the 6 days before it, as inclusive ISO dates. */
export function recentWindow(today: string): { from: string; to: string } {
  return { from: addDays(today, -(DIGEST_WINDOW_DAYS - 1)), to: today };
}

type Shortened = { text: string; shortened: boolean };

function shorten(text: string, max: number): Shortened {
  return text.length > max
    ? { text: `${text.slice(0, max)}…`, shortened: true }
    : { text, shortened: false };
}

// Members are named to the model by a random alias, new for every digest
// (#137): "M-" and 6 letters or digits, leaving out 0, O, 1, I and L so
// that the model copies it exactly. Nobody can guess one or type it by
// accident, so a "Member 1" typed into an entry is never taken for a member.
const ALIAS_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const ALIAS_LENGTH = 6;

/** A new random member alias, such as "M-K7Q2PX". */
export function randomAlias(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ALIAS_LENGTH));
  // 256 is not a multiple of 31, so the first letters are a little more
  // likely; that does not matter for an alias that only has to be unguessable
  // for one run.
  const code = Array.from(
    bytes,
    (b) => ALIAS_ALPHABET[b % ALIAS_ALPHABET.length],
  ).join("");
  return `M-${code}`;
}

/**
 * What the model is given for one digest: the recent entries of this
 * project (newest first, capped, members named by alias, no links) and each
 * contributor's all-time planned and logged hours, removed contributors
 * included and marked. `entries` need only cover the 7-day window; any
 * outside it are ignored. `hoursEntries` is every entry's author and hours,
 * all dates, and alone decides the logged hours. Both must already be only
 * this project's entries that the member may read.
 */
export function buildDigestInput({
  members,
  planned,
  entries,
  hoursEntries,
  today,
  newAlias = randomAlias,
}: {
  members: readonly ProjectMemberRow[];
  planned: readonly PlannedHoursRow[];
  entries: readonly DigestSourceEntry[];
  hoursEntries: readonly DigestHoursEntry[];
  today: string;
  // Where the aliases come from; tests pass fixed ones.
  newAlias?: () => string;
}): DigestInput {
  const aliases = new Map<string, string>();
  const used = new Set<string>();
  const removed = new Set<string>();
  const names: DigestName[] = [];
  for (const member of members) {
    if (aliases.has(member.user_id)) continue;
    let alias = newAlias();
    while (used.has(alias)) alias = newAlias();
    used.add(alias);
    aliases.set(member.user_id, alias);
    if (member.removed === true) removed.add(member.user_id);
    names.push({ alias, label: memberLabel(member) });
  }

  const window = recentWindow(today);
  const recent = sortNewestFirst(
    entries.filter(
      (e) =>
        e.entry_date >= window.from &&
        e.entry_date <= window.to &&
        aliases.has(e.author_id),
    ),
  );
  const sent = recent.slice(0, MAX_DIGEST_ENTRIES);

  let shortenedCount = 0;
  const digestEntries = sent.map((e): DigestEntry => {
    const details = shorten(e.details, MAX_DETAILS_CHARS);
    const meeting = {
      attendees: e.attendees,
      decisions: e.decisions,
      actionItems: e.action_items,
    };
    let shortened = details.shortened;
    const extra: Partial<DigestEntry> = {};
    for (const [key, value] of Object.entries(meeting) as [
      "attendees" | "decisions" | "actionItems",
      string | null,
    ][]) {
      if (value === null || value === "") continue;
      const field = shorten(value, MAX_MEETING_FIELD_CHARS);
      shortened ||= field.shortened;
      extra[key] = field.text;
    }
    if (shortened) shortenedCount += 1;
    return {
      date: e.entry_date,
      author: aliases.get(e.author_id) ?? "",
      authorRemoved: removed.has(e.author_id),
      type: isEntryType(e.type) ? ENTRY_TYPE_LABELS[e.type] : "Other",
      hours: Number(e.hours),
      details: details.text,
      ...extra,
    };
  });

  const contributors = toSummaryMembers(members, planned);
  // The same sum as the dashboard's. The date range is not used, and the
  // type only counts entries by type, which the digest does not send; the
  // database allows only the listed types, so the dashboard drops none.
  const summary = summarizeContributions(
    contributors,
    hoursEntries.map((e) => ({
      authorId: e.author_id,
      entryDate: today,
      hours: Number(e.hours),
      type: "work" as const,
    })),
  );
  const hours = summary.contributors.map((row, i): DigestHours => ({
    member: aliases.get(row.userId) ?? "",
    removed: contributors[i].removed === true,
    plannedHours: row.plannedHours,
    loggedHours: row.loggedHours,
    plannedMinusLogged: row.difference,
  }));

  return {
    window,
    entries: digestEntries,
    hours,
    recentCount: recent.length,
    omittedCount: recent.length - sent.length,
    shortenedCount,
    names,
  };
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The line shown with the digest when the input cap left entries out or
 * shortened them, or null when everything was sent as it is.
 */
export function digestNotice({
  omittedCount,
  shortenedCount,
  recentCount,
}: Pick<DigestInput, "omittedCount" | "shortenedCount" | "recentCount">):
  string | null {
  const parts: string[] = [];
  if (omittedCount > 0) {
    parts.push(
      `This digest covers the newest ${recentCount - omittedCount} of ${recentCount} entries from the last 7 days; ${plural(omittedCount, "older entry was", "older entries were")} left out.`,
    );
  }
  if (shortenedCount > 0) {
    parts.push(
      `${plural(shortenedCount, "long entry was", "long entries were")} shortened before the digest was written.`,
    );
  }
  return parts.length === 0 ? null : parts.join(" ");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Puts each member's name back where the digest uses their alias. Only this
 * digest's own aliases are replaced, so any other text, such as a "Member 1"
 * typed into an entry, stays as it is. A "Member" or "Members" that starts
 * a sentence, line or list item just before an alias is dropped with it, so
 * "Members M-AAAAAA and M-BBBBBB" reads as the two names.
 */
export function restoreMemberNames(
  text: string,
  names: readonly DigestName[],
): string {
  // With no aliases the pattern below would match at every word boundary.
  if (names.length === 0) return text;
  const byAlias: Record<string, string> = Object.fromEntries(
    names.map((n) => [n.alias, n.label]),
  );
  const alternatives = names.map((n) => escapeRegExp(n.alias)).join("|");
  // "Member" or "Members" goes with the alias only where nothing qualifies
  // it: at the start of the text, a line, a sentence, a list item or a
  // bracket. "Removed member M-…" and "team members M-…" keep the word.
  const pattern = new RegExp(
    `(?:(?<=(?:^|[\\n.!?:;(*•-])[ \\t]*)[Mm]embers? )?\\b(${alternatives})\\b`,
    "g",
  );
  // Every alias the pattern can match is in byAlias.
  return text.replace(pattern, (_match, alias: string) => byAlias[alias]);
}

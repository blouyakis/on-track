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

// An entry row as the server reads it from the entries table.
export type DigestSourceEntry = {
  author_id: string;
  entry_date: string;
  hours: number;
  type: string;
  details: string;
  link: string | null;
  attendees: string | null;
  decisions: string | null;
  action_items: string | null;
  created_at: string;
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

function aliasFor(index: number): string {
  return `Member ${index + 1}`;
}

/**
 * What the model is given for one digest: the recent entries of this
 * project (newest first, capped, members named by alias, no links) and each
 * contributor's all-time planned and logged hours, removed contributors
 * included and marked. `entries` must already be only this project's
 * entries that the member may read.
 */
export function buildDigestInput({
  members,
  planned,
  entries,
  today,
}: {
  members: readonly ProjectMemberRow[];
  planned: readonly PlannedHoursRow[];
  entries: readonly DigestSourceEntry[];
  today: string;
}): DigestInput {
  const aliases = new Map<string, string>();
  const removed = new Set<string>();
  const names: DigestName[] = [];
  for (const member of members) {
    if (aliases.has(member.user_id)) continue;
    const alias = aliasFor(aliases.size);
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
  const summary = summarizeContributions(
    contributors,
    entries.flatMap((e) =>
      isEntryType(e.type)
        ? [
            {
              authorId: e.author_id,
              entryDate: e.entry_date,
              hours: Number(e.hours),
              type: e.type,
            },
          ]
        : [],
    ),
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

/**
 * Puts each member's name back where the digest uses their alias. An alias
 * the map does not know is left as it is.
 */
export function restoreMemberNames(
  text: string,
  names: readonly DigestName[],
): string {
  const byAlias = new Map(names.map((n) => [n.alias, n.label]));
  return text.replace(
    /\bMember (\d+)\b/g,
    (match) => byAlias.get(match) ?? match,
  );
}

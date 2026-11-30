// The entry validation rules from "Entry validation" in docs/PRD.md. Pure:
// plain strings in, a result value out. The server action runs this before
// saving; the form's own checks are only for the user's convenience.

import { isEntryType, type EntryType } from "@/lib/entry-types";

export type EntryField = "date" | "hours" | "type" | "details" | "link";

// What the form posts: every field as raw text.
export type EntryInput = Record<EntryField, string>;

export type EntryFieldError = { field: EntryField; message: string };

export type ValidEntry = {
  date: string;
  hours: number;
  type: EntryType;
  details: string;
  link: string | null;
};

export type EntryValidationResult =
  { ok: true; entry: ValidEntry } | { ok: false; errors: EntryFieldError[] };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// A YYYY-MM-DD string naming a day that exists on the calendar.
function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function dateError(date: string, today: string): string | null {
  if (date === "") return "Date is required.";
  if (!isCalendarDate(date)) return "Enter a valid date.";
  // YYYY-MM-DD strings sort the same way as the days they name.
  if (date > today) return "Date cannot be in the future.";
  return null;
}

// Digits with an optional fraction, e.g. "2", "1.5" or ".25", and an optional
// minus sign so negative hours get the "greater than 0" message.
const HOURS_PATTERN = /^-?(\d+|\d*\.\d+)$/;

function hoursError(hours: string): string | null {
  if (hours === "") return "Hours are required.";
  if (!HOURS_PATTERN.test(hours)) return "Hours must be a number.";
  // The hours column is numeric(4, 2); the database would round more.
  if (/\.\d{3,}$/.test(hours)) {
    return "Hours can have at most two decimal places.";
  }
  const value = Number(hours);
  if (value <= 0) return "Hours must be greater than 0.";
  if (value > 24) return "Hours cannot be more than 24.";
  return null;
}

// The listed type, or the message that says why there is none. Returning the
// narrowed type means a rejected type always comes with its message.
function checkType(
  type: string,
): { type: EntryType; message: null } | { type: null; message: string } {
  if (type === "") return { type: null, message: "Type is required." };
  if (!isEntryType(type)) {
    return { type: null, message: "Choose a type from the list." };
  }
  return { type, message: null };
}

const LINK_MESSAGE =
  "Link must be a valid URL starting with http:// or https://.";

// Only absolute web links. The project log renders the link as an href, so
// schemes such as javascript: must be rejected here. The text is saved as
// typed, so it must already look like a web address: the URL parser alone
// would accept "https:example.com" and drop tabs.
const WEB_ADDRESS_PATTERN = /^https?:\/\/\S+$/i;

function isWebUrl(value: string): boolean {
  if (!WEB_ADDRESS_PATTERN.test(value)) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === "http:" || url.protocol === "https:";
}

// `today` is the latest allowed date, as YYYY-MM-DD.
export function validateEntry(
  input: EntryInput,
  today: string,
): EntryValidationResult {
  const date = input.date.trim();
  const hours = input.hours.trim();
  const details = input.details.trim();
  const link = input.link.trim();
  const errors: EntryFieldError[] = [];

  const dateMessage = dateError(date, today);
  if (dateMessage) errors.push({ field: "date", message: dateMessage });
  const hoursMessage = hoursError(hours);
  if (hoursMessage) errors.push({ field: "hours", message: hoursMessage });
  const checkedType = checkType(input.type.trim());
  if (checkedType.message !== null) {
    errors.push({ field: "type", message: checkedType.message });
  }
  if (details === "") {
    errors.push({ field: "details", message: "Details are required." });
  }
  if (link !== "" && !isWebUrl(link)) {
    errors.push({ field: "link", message: LINK_MESSAGE });
  }

  if (errors.length > 0 || checkedType.type === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    entry: {
      date,
      hours: Number(hours),
      type: checkedType.type,
      details,
      link: link === "" ? null : link,
    },
  };
}

// "Today" is the latest calendar date anywhere: the date at UTC+14, the
// furthest-ahead time zone. A date is rejected only when it is in the future
// everywhere, so no contributor is told that their own today is in the future.
// The cost is that a contributor can enter a date up to one day ahead of their
// own. UTC+14 has no daylight saving, so a fixed offset is enough and the
// server's time zone does not matter.
const LATEST_OFFSET_MS = 14 * 60 * 60 * 1000;

export function todayForEntries(now: Date): string {
  return new Date(now.getTime() + LATEST_OFFSET_MS).toISOString().slice(0, 10);
}

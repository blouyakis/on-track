// The entry validation rules from "Entry validation" in docs/PRD.md. Pure:
// plain strings in, a result value out. The server action runs this before
// saving; the form's own checks are only for the user's convenience.

export type EntryField = "date" | "hours" | "type" | "details" | "link";

// What the form posts: every field as raw text.
export type EntryInput = Record<EntryField, string>;

export type EntryFieldError = { field: EntryField; message: string };

export type ValidEntry = {
  date: string;
  hours: number;
  type: string;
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

// `today` is the latest allowed date, as YYYY-MM-DD.
export function validateEntry(
  input: EntryInput,
  today: string,
): EntryValidationResult {
  const date = input.date.trim();
  const errors: EntryFieldError[] = [];

  const dateMessage = dateError(date, today);
  if (dateMessage) errors.push({ field: "date", message: dateMessage });

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    entry: {
      date,
      hours: Number(input.hours),
      type: input.type,
      details: input.details,
      link: input.link,
    },
  };
}

export function todayForEntries(now: Date): string {
  void now;
  throw new Error("todayForEntries is not implemented yet");
}

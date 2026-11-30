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

// `today` is the latest allowed date, as YYYY-MM-DD.
export function validateEntry(
  input: EntryInput,
  today: string,
): EntryValidationResult {
  void input;
  void today;
  throw new Error("validateEntry is not implemented yet");
}

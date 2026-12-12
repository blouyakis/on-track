// Planned hours for one contributor, as the overseer types them on the
// dashboard. Pure: raw text in, a result value out. The server action runs
// this before saving; the form's own checks are only for convenience. The
// database function set_planned_hours checks the same limits again.

export const MAX_PLANNED_HOURS = 10000;

export type PlannedHoursResult =
  { ok: true; value: number | null } | { ok: false; message: string };

// Digits with an optional fraction, e.g. "40", "12.5" or ".75", and an
// optional minus sign so negative hours get their own message.
const HOURS_PATTERN = /^-?(\d+|\d*\.\d+)$/;

const failure = (message: string): PlannedHoursResult => ({
  ok: false,
  message,
});

export function parsePlannedHours(raw: string): PlannedHoursResult {
  const text = raw.trim();
  // An empty field clears the planned hours.
  if (text === "") return { ok: true, value: null };

  if (!HOURS_PATTERN.test(text)) {
    return failure("Planned hours must be a number.");
  }
  // `+ 0` turns -0 into 0, so a minus sign on zero is just zero.
  const value = Number(text) + 0;
  if (value < 0) return failure("Planned hours cannot be negative.");
  // The planned_hours column is numeric(7, 2); the database would round more.
  // Without its trailing zeros, the number may have at most two decimal
  // places: 1.500 is 1.5 and is accepted, but 1.0010 is 1.001 and is not.
  if (/\.\d{2}\d*[1-9]\d*$/.test(text)) {
    return failure("Planned hours can have at most two decimal places.");
  }
  if (value > MAX_PLANNED_HOURS) {
    return failure(`Planned hours cannot be more than ${MAX_PLANNED_HOURS}.`);
  }
  return { ok: true, value };
}

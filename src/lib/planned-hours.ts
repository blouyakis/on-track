// Planned hours for one contributor, as the overseer types them on the
// dashboard. Pure: raw text in, a result value out. The server action runs
// this before saving; the form's own checks are only for convenience.

export type PlannedHoursResult =
  { ok: true; value: number | null } | { ok: false; message: string };

export function parsePlannedHours(raw: string): PlannedHoursResult {
  const text = raw.trim();
  // An empty field clears the planned hours.
  if (text === "") return { ok: true, value: null };
  return { ok: true, value: Number(text) };
}

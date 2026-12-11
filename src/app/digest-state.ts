// What the digest route (/api/digest/[projectId]) answers, as JSON, and the
// page shows. It lives apart from the route so the browser code can import
// it without the server code.

// One contributor's all-time planned and logged hours, the same numbers as
// the overseer dashboard, worked out on the server and shown as a table.
export type DigestHoursRow = {
  member: string;
  plannedHours: number | null;
  loggedHours: number;
  plannedMinusLogged: number | null;
};

export type DigestState = {
  // idle: nothing asked yet. ready: a digest to show. empty: no recent
  // entries, so nothing was written and nothing counted. limit: today's
  // digests are used up. error: something failed; the message says what.
  status: "idle" | "ready" | "empty" | "limit" | "error";
  // The digest text, shown on the page only and never saved.
  digest: string | null;
  // Said with the digest when the input cap left entries out or shortened
  // them.
  notice: string | null;
  message: string | null;
  // This member's digests left today in this project, or null when the
  // route did not learn a new count (the page keeps the one it shows).
  runsLeft: number | null;
  // With a digest only: the hours comparison from code, not from the
  // model's text, so an entry cannot make the digest misstate them.
  hours?: DigestHoursRow[];
};

export const initialDigestState: DigestState = {
  status: "idle",
  digest: null,
  notice: null,
  message: null,
  runsLeft: null,
};

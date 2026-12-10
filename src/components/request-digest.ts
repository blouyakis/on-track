import {
  initialDigestState,
  type DigestHoursRow,
  type DigestState,
} from "@/app/digest-state";

// Asks the digest route for this member's digest, from the browser. The
// route decides everything; this only checks that the answer has the shape
// the page expects, and turns anything else into a readable message.

const FAILED_STATE: DigestState = {
  ...initialDigestState,
  status: "error",
  message: "The digest could not be made. Try again.",
};

const STATUSES: readonly DigestState["status"][] = [
  "idle",
  "ready",
  "empty",
  "limit",
  "error",
];

const textOrNull = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

const numberOrNull = (value: unknown): value is number | null =>
  value === null || typeof value === "number";

function isHoursRow(value: unknown): value is DigestHoursRow {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.member === "string" &&
    numberOrNull(row.plannedHours) &&
    typeof row.loggedHours === "number" &&
    numberOrNull(row.plannedMinusLogged)
  );
}

function toDigestState(body: unknown): DigestState | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const status = STATUSES.find((s) => s === b.status);
  if (
    !status ||
    !textOrNull(b.digest) ||
    !textOrNull(b.notice) ||
    !textOrNull(b.message) ||
    !numberOrNull(b.runsLeft)
  ) {
    return null;
  }
  const state: DigestState = {
    status,
    digest: b.digest,
    notice: b.notice,
    message: b.message,
    runsLeft: b.runsLeft,
  };
  if (b.hours === undefined) return state;
  if (!Array.isArray(b.hours) || !b.hours.every(isHoursRow)) return null;
  return { ...state, hours: b.hours };
}

export async function requestProjectDigest(
  projectId: string,
): Promise<DigestState> {
  try {
    const response = await fetch(
      `/api/digest/${encodeURIComponent(projectId)}`,
      { method: "POST", cache: "no-store", credentials: "same-origin" },
    );
    const body: unknown = await response.json();
    return toDigestState(body) ?? FAILED_STATE;
  } catch {
    return FAILED_STATE;
  }
}

import "server-only";
import { digestAgentAvailable, runDigestAgent } from "@/app/digest-agent";
import type { DigestState } from "@/app/digest-state";
import { loadMemberships } from "@/app/membership-lookup";
import { DIGEST_SYSTEM_PROMPT, digestUserMessage } from "@/lib/digest-prompt";
import { todayForEntries } from "@/lib/entry-validation";
import {
  DAILY_DIGEST_LIMIT,
  buildDigestInput,
  digestNotice,
  recentWindow,
  restoreMemberNames,
  type DigestHoursEntry,
  type DigestSourceEntry,
} from "@/lib/project-digest";
import type { PlannedHoursRow, ProjectMemberRow } from "@/lib/summary-members";
import { canReadProject } from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";

const SIGN_IN_MESSAGE = "Sign in to get a digest.";
const NO_ACCESS_MESSAGE =
  "This project does not exist, or you are not a member of it.";
const NO_RECENT_MESSAGE =
  "There are no entries from the last 7 days to describe.";
const UNAVAILABLE_MESSAGE =
  "The digest is not available right now. Try again later.";
const FAILED_MESSAGE = "The digest could not be made. Try again.";
// PRD: the message does not name a day.
const LIMIT_MESSAGE = `You've used today's ${DAILY_DIGEST_LIMIT} digests. Try again after the daily reset.`;
const MODEL_ERROR_MESSAGE = `The digest could not be written. This attempt counts toward today's ${DAILY_DIGEST_LIMIT}.`;
const TIMEOUT_MESSAGE = `The digest took too long. This attempt counts toward today's ${DAILY_DIGEST_LIMIT}.`;

// What the digest route answers: the state the page shows, and the HTTP
// status that goes with it.
export type DigestOutcome = { state: DigestState; httpStatus: number };

export const FORBIDDEN_MESSAGE = FAILED_MESSAGE;

export function failure(
  message: string,
  httpStatus: number,
  status: DigestState["status"] = "error",
  runsLeft: number | null = null,
): DigestOutcome {
  return {
    state: { status, digest: null, notice: null, message, runsLeft },
    httpStatus,
  };
}

// The Supabase client is not typed against the schema yet, so each row is
// checked here instead of being trusted.
function record(row: unknown): Record<string, unknown> | null {
  return typeof row === "object" && row !== null
    ? (row as Record<string, unknown>)
    : null;
}

function toMember(row: unknown): ProjectMemberRow | null {
  const r = record(row);
  if (!r) return null;
  const { user_id, email, role, removed } = r;
  return typeof user_id === "string" &&
    typeof email === "string" &&
    typeof role === "string"
    ? { user_id, email, role, removed: removed === true }
    : null;
}

function toPlanned(row: unknown): PlannedHoursRow | null {
  const r = record(row);
  if (!r || typeof r.user_id !== "string") return null;
  const planned = r.planned_hours;
  return {
    user_id: r.user_id,
    planned_hours:
      typeof planned === "number" || typeof planned === "string"
        ? planned
        : null,
  };
}

const text = (value: unknown): string | null =>
  typeof value === "string" ? value : null;

function toEntry(row: unknown): DigestSourceEntry | null {
  const r = record(row);
  if (!r) return null;
  const hours = Number(r.hours);
  if (
    typeof r.author_id !== "string" ||
    typeof r.entry_date !== "string" ||
    typeof r.type !== "string" ||
    typeof r.details !== "string" ||
    typeof r.created_at !== "string" ||
    !Number.isFinite(hours)
  ) {
    return null;
  }
  return {
    author_id: r.author_id,
    entry_date: r.entry_date,
    hours,
    type: r.type,
    details: r.details,
    attendees: text(r.attendees),
    decisions: text(r.decisions),
    action_items: text(r.action_items),
    created_at: r.created_at,
  };
}

function toHoursEntry(row: unknown): DigestHoursEntry | null {
  const r = record(row);
  if (!r) return null;
  const hours = Number(r.hours);
  return typeof r.author_id === "string" && Number.isFinite(hours)
    ? { author_id: r.author_id, hours }
    : null;
}

function rows<T>(data: unknown, parse: (row: unknown) => T | null): T[] {
  return Array.isArray(data)
    ? data.map(parse).filter((row): row is T => row !== null)
    : [];
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// The API returns at most 1000 rows per request (`max_rows`), so entries
// are read page by page, ordered by id, until a page comes back empty, the
// same as the overseer dashboard (#112). Otherwise the all-time hours would
// not match the dashboard's.
const ENTRIES_PAGE_SIZE = 1000;

type Page = PromiseLike<{
  data: unknown;
  error: { message: string } | null;
}>;

async function loadPaged(
  page: (from: number, to: number) => Page,
): Promise<{ data: unknown[] | null; error: { message: string } | null }> {
  const all: unknown[] = [];
  for (;;) {
    const { data, error } = await page(
      all.length,
      all.length + ENTRIES_PAGE_SIZE - 1,
    );
    if (error) return { data: null, error };
    if (!Array.isArray(data) || data.length === 0) {
      return { data: all, error: null };
    }
    all.push(...(data as unknown[]));
  }
}

// The text of the entries in the 7-day window only (#137): older entries'
// text is never read.
function loadRecentEntries(
  supabase: SupabaseClient,
  projectId: string,
  window: { from: string; to: string },
) {
  return loadPaged((from, to) =>
    supabase
      .from("entries")
      .select(
        "author_id, entry_date, hours, type, details, attendees, decisions, action_items, created_at",
      )
      .eq("project_id", projectId)
      .gte("entry_date", window.from)
      .lte("entry_date", window.to)
      .order("id")
      .range(from, to),
  );
}

// Every entry's author and hours, all dates, for the hours comparison.
function loadAllHours(supabase: SupabaseClient, projectId: string) {
  return loadPaged((from, to) =>
    supabase
      .from("entries")
      .select("author_id, hours")
      .eq("project_id", projectId)
      .order("id")
      .range(from, to),
  );
}

/**
 * Writes a short digest of the project's last 7 days for the signed-in
 * member (PRD "Project digest"). The project id is a request only: who is
 * asking comes from the session and what they may read from their
 * membership. The checks run in the PRD's order, and a run is counted in
 * the database just before the model is called. Only the route handler at
 * /api/digest/[projectId] calls this, so only that route's function
 * carries the Agent SDK's binary.
 */
export async function getProjectDigest(
  projectId: string,
): Promise<DigestOutcome> {
  // 1. Who is asking? Never assume the page already checked.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return failure(SIGN_IN_MESSAGE, 401);

  // 2. A current member of this project, contributor or overseer. A removed
  // contributor counts as no membership.
  const memberships =
    typeof projectId === "string" && projectId !== ""
      ? await loadMemberships(supabase, projectId, [user.id])
      : [];
  if (!canReadProject(user.id, projectId, memberships)) {
    return failure(NO_ACCESS_MESSAGE, 404);
  }

  // 3. Only what this member can already read: the project's entries (Row
  // Level Security applies to this client), its members and planned hours.
  // Entry text is read for the last 7 days only; all dates give only each
  // entry's author and hours. "Today" is the date at UTC+14, as for entries.
  const today = todayForEntries(new Date());
  const window = recentWindow(today);
  const [entriesResult, hoursResult, membersResult, plannedResult] =
    await Promise.all([
      loadRecentEntries(supabase, projectId, window),
      loadAllHours(supabase, projectId),
      supabase.rpc("project_members", { p_project_id: projectId }),
      supabase
        .from("memberships")
        .select("user_id, planned_hours")
        .eq("project_id", projectId),
    ]);
  const loadError =
    entriesResult.error ??
    hoursResult.error ??
    membersResult.error ??
    plannedResult.error;
  if (loadError) {
    console.error("Loading data for a digest failed:", loadError.message);
    return failure(FAILED_MESSAGE, 500);
  }

  const input = buildDigestInput({
    members: rows(membersResult.data, toMember),
    planned: rows(plannedResult.data, toPlanned),
    entries: rows(entriesResult.data, toEntry),
    hoursEntries: rows(hoursResult.data, toHoursEntry),
    today,
  });

  // 4. No recent entries: nothing to describe, checked before the limit,
  // and it does not count.
  if (input.recentCount === 0) return failure(NO_RECENT_MESSAGE, 200, "empty");

  // 5. No key, or no way to run the agent on this server: the request
  // cannot be sent, so it does not count.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("The project digest has no API key configured.");
    return failure(UNAVAILABLE_MESSAGE, 503);
  }
  if (!digestAgentAvailable()) {
    console.error("The project digest agent cannot run on this server.");
    return failure(UNAVAILABLE_MESSAGE, 503);
  }

  // 6. Count the run, atomically, in the database. At the limit, refuse
  // without calling the model.
  const { data: claimed, error: claimError } = await supabase.rpc(
    "claim_digest_run",
    { p_project_id: projectId },
  );
  if (claimError) {
    console.error("Counting a digest run failed:", claimError.message);
    return failure(FAILED_MESSAGE, 500);
  }
  const runsLeft: unknown = claimed;
  if (typeof runsLeft !== "number") return failure(NO_ACCESS_MESSAGE, 404);
  if (runsLeft < 0) return failure(LIMIT_MESSAGE, 429, "limit", 0);

  // 7. The run has counted from here on, whatever the model does.
  const result = await runDigestAgent({
    systemPrompt: DIGEST_SYSTEM_PROMPT,
    userMessage: digestUserMessage(input),
    apiKey,
  });
  if (!result.ok) {
    return result.reason === "timeout"
      ? failure(TIMEOUT_MESSAGE, 504, "error", runsLeft)
      : failure(MODEL_ERROR_MESSAGE, 502, "error", runsLeft);
  }

  const labels = new Map(input.names.map((n) => [n.alias, n.label]));
  return {
    httpStatus: 200,
    state: {
      status: "ready",
      digest: restoreMemberNames(result.text, input.names),
      notice: digestNotice(input),
      message: null,
      runsLeft,
      hours: input.hours.map((row) => ({
        member: labels.get(row.member) ?? row.member,
        plannedHours: row.plannedHours,
        loggedHours: row.loggedHours,
        plannedMinusLogged: row.plannedMinusLogged,
      })),
    },
  };
}

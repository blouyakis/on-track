import Link from "next/link";
import { BackToProjects, ProjectTabs } from "@/components/project-tabs";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PlannedHoursForm } from "@/components/planned-hours-form";
import { SignedInBar } from "@/components/signed-in-bar";
import { SIGN_IN_PATH } from "@/lib/auth-routes";
import {
  summarizeContributions,
  type ContributorSummary,
  type SummaryEntry,
} from "@/lib/contribution-summary";
import { ENTRY_TYPES, ENTRY_TYPE_LABELS, isEntryType } from "@/lib/entry-types";
import { memberLabel } from "@/lib/member-label";
import { projectPath } from "@/lib/project-path";
import {
  toSummaryMembers,
  type PlannedHoursRow,
  type ProjectMemberRow,
} from "@/lib/summary-members";
import {
  canReadProject,
  canViewSummary,
  type Membership,
} from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";
import {
  cardClass,
  cardTitleClass,
  emptyStateClass,
  errorNoticeClass,
  linkClass,
  mutedClass,
} from "@/components/ui";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type MembershipRow = {
  project_id: string;
  role: string;
  removed_at: string | null;
};
type ProjectRow = { name: string };

// The outer cells line up with the card's padding, since the table runs to
// the card's edges.
const cellClass =
  "px-3 py-2.5 align-middle first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6";
// Numbers line up on the right, in digits of equal width.
const numberClass = `${cellClass} text-right tabular-nums`;

// The membership row as the visibility rules in src/lib/ read it. A missing
// row, or a role the app does not know, is no membership at all. A removed
// row (#81) is passed on as removed, which the rules also treat as none;
// Row Level Security normally hides it already.
function toMemberships(
  userId: string,
  row: MembershipRow | null,
): Membership[] {
  if (!row) return [];
  if (row.role !== "contributor" && row.role !== "overseer") return [];
  const removed = row.removed_at !== null && row.removed_at !== undefined;
  return [{ userId, projectId: row.project_id, role: row.role, removed }];
}

// The Supabase client is not typed against the schema yet, so rows are
// checked here instead of being trusted.
function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === "object" && row !== null;
}

function toMember(row: unknown): ProjectMemberRow | null {
  if (!isRecord(row)) return null;
  const { user_id, email, role, removed } = row;
  return typeof user_id === "string" &&
    typeof email === "string" &&
    typeof role === "string"
    ? { user_id, email, role, removed: removed === true }
    : null;
}

function toPlannedHours(row: unknown): PlannedHoursRow | null {
  if (!isRecord(row)) return null;
  const { user_id, planned_hours } = row;
  if (typeof user_id !== "string") return null;
  return typeof planned_hours === "number" || typeof planned_hours === "string"
    ? { user_id, planned_hours }
    : { user_id, planned_hours: null };
}

function toSummaryEntry(row: unknown): SummaryEntry | null {
  if (!isRecord(row)) return null;
  const { author_id, entry_date, hours, type } = row;
  const numericHours = typeof hours === "string" ? Number(hours) : hours;
  return typeof author_id === "string" &&
    typeof entry_date === "string" &&
    typeof numericHours === "number" &&
    typeof type === "string" &&
    isEntryType(type)
    ? { authorId: author_id, entryDate: entry_date, hours: numericHours, type }
    : null;
}

function rowsOf<T>(data: unknown, convert: (row: unknown) => T | null): T[] {
  if (!Array.isArray(data)) return [];
  return data.map(convert).filter((row): row is T => row !== null);
}

// The API returns at most `max_rows` rows per request (1000 in
// supabase/config.toml), so the entries are read page by page until a page
// comes back empty. Every entry has to be summed, or the totals are wrong.
// Pages are ordered by id so that no entry is skipped or read twice.
const ENTRIES_PAGE_SIZE = 1000;

type EntriesResult = {
  data: unknown[] | null;
  error: { message: string } | null;
};

async function loadAllEntries(
  supabase: SupabaseClient,
  projectId: string,
): Promise<EntriesResult> {
  const rows: unknown[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("entries")
      .select("id, author_id, entry_date, hours, type")
      .eq("project_id", projectId)
      .order("id")
      .range(rows.length, rows.length + ENTRIES_PAGE_SIZE - 1);
    if (error) return { data: null, error };
    const page: unknown = data;
    // Stopping on an empty page, not a short one, keeps every row even if
    // the server's limit is lower than the page size.
    if (!Array.isArray(page) || page.length === 0) {
      return { data: rows, error: null };
    }
    rows.push(...page);
  }
}

// "Work 3 · Meeting 2": only the types the contributor logged, in PRD order.
function countsText(countsByType: ContributorSummary["countsByType"]): string {
  const parts = ENTRY_TYPES.filter((type) => countsByType[type] > 0).map(
    (type) => `${ENTRY_TYPE_LABELS[type]} ${countsByType[type]}`,
  );
  return parts.length > 0 ? parts.join(" · ") : "No entries";
}

// Reads the session cookie and the project in the URL, so it must render
// inside <Suspense> and is never cached: the numbers are per project and
// have to be fresh after each change.
export async function OverseerDashboard({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  // Request time only: the Supabase client reads the clock to check whether
  // the session has expired, which must not run during a prerender.
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Signed out: nothing about any project is read or shown.
  if (!user) redirect(SIGN_IN_PATH);

  const { projectId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <SignedInBar email={user.email} />
      {await dashboardContent(supabase, user.id, projectId)}
    </div>
  );
}

async function dashboardContent(
  supabase: SupabaseClient,
  userId: string,
  projectId: string,
) {
  // The project in the URL is only a request. What the user may see comes
  // from their membership in it, looked up here.
  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("project_id, role, removed_at")
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .limit(1)
    .maybeSingle()
    .overrideTypes<MembershipRow, { merge: false }>();

  if (membershipError) {
    console.error("Loading a membership failed:", membershipError.message);
  }

  const memberships = toMemberships(userId, membership ?? null);

  // No membership, no data: the same answer as the project page gives.
  if (!canReadProject(userId, projectId, memberships)) {
    return (
      <p className={emptyStateClass}>
        This project does not exist, or you are not a member of it.
      </p>
    );
  }

  const backLink = (
    <p>
      <Link href={projectPath(projectId)} className={linkClass}>
        Back to the project
      </Link>
    </p>
  );

  // A contributor knows the project, but the summary is the overseer's.
  if (!canViewSummary(userId, projectId, memberships)) {
    return (
      <div className="flex flex-col gap-4">
        <p className={emptyStateClass}>
          Only the project&apos;s overseer can see this dashboard.
        </p>
        {backLink}
      </div>
    );
  }

  const [projectResult, membersResult, plannedResult, entriesResult] =
    await Promise.all([
      supabase
        .from("projects")
        .select("name")
        .eq("id", projectId)
        .maybeSingle()
        .overrideTypes<ProjectRow, { merge: false }>(),
      // Who is on the project. Every contributor membership is passed to
      // the summary, so entries by any contributor count.
      supabase.rpc("project_members", { p_project_id: projectId }),
      supabase
        .from("memberships")
        .select("user_id, planned_hours")
        .eq("project_id", projectId),
      loadAllEntries(supabase, projectId),
    ]);

  // The name is only the heading, so the dashboard is still shown without it.
  if (projectResult.error) {
    console.error(
      "Loading the project name failed:",
      projectResult.error.message,
    );
  }

  const failed = [membersResult, plannedResult, entriesResult].find(
    (result) => result.error,
  );
  if (failed?.error) {
    console.error("Loading the dashboard failed:", failed.error.message);
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <p className={errorNoticeClass}>The dashboard could not be loaded.</p>
      </div>
    );
  }

  const contributors = toSummaryMembers(
    rowsOf(membersResult.data, toMember),
    rowsOf(plannedResult.data, toPlannedHours),
  );
  const summary = summarizeContributions(
    contributors,
    rowsOf(entriesResult.data, toSummaryEntry),
  );
  const byUser = new Map(contributors.map((c) => [c.userId, c]));

  return (
    <div className="flex flex-col gap-6">
      <BackToProjects />
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          {projectResult.data?.name ?? "Your project"}: dashboard
        </h2>
        <ProjectTabs projectId={projectId} current="dashboard" showDashboard />
      </div>

      <section aria-labelledby="summary" className={cardClass}>
        <h3 id="summary" className={cardTitleClass}>
          Planned and logged hours
        </h3>
        {summary.contributors.length === 0 ? (
          <p className={emptyStateClass}>No contributors have joined yet.</p>
        ) : (
          <div className="relative -mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                <tr>
                  <th scope="col" className={cellClass}>
                    Contributor
                  </th>
                  <th scope="col" className={numberClass}>
                    Planned
                  </th>
                  <th scope="col" className={numberClass}>
                    Logged
                  </th>
                  <th scope="col" className={numberClass}>
                    Planned minus logged
                  </th>
                  <th scope="col" className={numberClass}>
                    Share
                  </th>
                  <th scope="col" className={cellClass}>
                    Entries by type
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.contributors.map((row) => {
                  const member = byUser.get(row.userId);
                  const email = member?.email ?? "Unknown member";
                  // A removed contributor still counts, marked "(removed)".
                  // Their planned hours cannot change until they rejoin.
                  const removed = member?.removed === true;
                  return (
                    <tr
                      key={row.userId}
                      className="border-b border-zinc-100 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                    >
                      <th scope="row" className={`${cellClass} font-medium`}>
                        {member ? memberLabel(member) : email}
                      </th>
                      <td className={numberClass}>
                        {removed ? (
                          (row.plannedHours ?? "Not set")
                        ) : (
                          <PlannedHoursForm
                            projectId={projectId}
                            contributorId={row.userId}
                            contributorEmail={email}
                            plannedHours={row.plannedHours}
                          />
                        )}
                      </td>
                      <td className={numberClass}>{row.loggedHours}</td>
                      {row.difference !== null && row.difference < 0 ? (
                        <td
                          data-over-plan="true"
                          className={`${numberClass} font-semibold text-red-700 dark:text-red-400`}
                        >
                          {row.difference}
                        </td>
                      ) : (
                        <td className={numberClass}>
                          {row.difference === null ? "Not set" : row.difference}
                        </td>
                      )}
                      <td className={numberClass}>{row.sharePercent}%</td>
                      <td className={cellClass}>
                        {countsText(row.countsByType)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-zinc-200 dark:border-zinc-700">
                  <th scope="row" className={cellClass}>
                    Total
                  </th>
                  <td className={numberClass} />
                  <td className={`${numberClass} font-semibold`}>
                    {summary.totalLoggedHours}
                  </td>
                  <td className={cellClass} colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {summary.contributors.length > 0 && (
          <p className={mutedClass}>
            A negative difference means more hours logged than planned, shown in
            red.
          </p>
        )}
      </section>
    </div>
  );
}

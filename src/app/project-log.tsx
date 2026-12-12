import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { EntryFilterForm } from "@/components/entry-filter-form";
import { EntryForm } from "@/components/entry-form";
import { EntryList, type EntryRow } from "@/components/entry-list";
import { MemberList } from "@/components/member-list";
import { ProjectDigest } from "@/components/project-digest";
import { ReplaceInviteCode } from "@/components/replace-invite-code";
import { ReportDownload } from "@/components/report-download";
import { SignedInBar } from "@/components/signed-in-bar";
import { HOME_PATH, SIGN_IN_PATH } from "@/lib/auth-routes";
import {
  filterEntries,
  parseEntryFilters,
  type FilterParams,
} from "@/lib/entry-filters";
import { memberLabel } from "@/lib/member-label";
import { dashboardPath, projectPath } from "@/lib/project-path";
import { sortNewestFirst } from "@/lib/sort-entries";
import { toSummaryMembers, type PlannedHoursRow } from "@/lib/summary-members";
import {
  canManageMembers,
  canModifyEntry,
  canReadProject,
  canSeeInviteCode,
  canViewSummary,
  type Membership,
} from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";
import {
  buttonSmallClass,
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
type MemberRow = {
  user_id: string;
  email: string;
  role: string;
  // A contributor the overseer removed (#81). Their entries stay.
  removed: boolean;
};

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

// The Supabase client is not typed against the schema yet, so a row from the
// members function is checked here instead of being trusted.
function toMember(row: unknown): MemberRow | null {
  if (typeof row !== "object" || row === null) return null;
  const { user_id, email, role, removed } = row as Record<string, unknown>;
  return typeof user_id === "string" &&
    typeof email === "string" &&
    typeof role === "string"
    ? { user_id, email, role, removed: removed === true }
    : null;
}

// A memberships row read for its planned hours, checked like toMember.
// numeric can arrive as text; toSummaryMembers converts it.
function toPlannedHours(row: unknown): PlannedHoursRow | null {
  if (typeof row !== "object" || row === null) return null;
  const { user_id, planned_hours } = row as Record<string, unknown>;
  if (typeof user_id !== "string") return null;
  return typeof planned_hours === "number" || typeof planned_hours === "string"
    ? { user_id, planned_hours }
    : { user_id, planned_hours: null };
}

// Reads the session cookie, the project in the URL and the filters in its
// search params, so it must render inside <Suspense> and is never cached:
// the data is per user and has to be fresh after each new entry.
export async function ProjectLog({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<FilterParams>;
}) {
  // Request time only: the Supabase client reads the clock to check whether
  // the session has expired, which must not run during a prerender.
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Signed out: nothing about any project is read or shown. The proxy has
  // normally redirected already; this is the check next to the data.
  if (!user) redirect(SIGN_IN_PATH);

  const { projectId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <SignedInBar email={user.email} />

      <p>
        <Link href={HOME_PATH} className={linkClass}>
          Your projects
        </Link>
      </p>

      {await projectContent(supabase, user.id, projectId, await searchParams)}
    </div>
  );
}

async function projectContent(
  supabase: SupabaseClient,
  userId: string,
  projectId: string,
  searchParams: FilterParams,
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

  // No membership, no data: not the project's name, and nothing that tells a
  // project the user is not in apart from one that does not exist.
  if (!canReadProject(userId, projectId, memberships)) {
    return (
      <p className={emptyStateClass}>
        This project does not exist, or you are not a member of it.
      </p>
    );
  }

  const isContributor = memberships[0].role === "contributor";
  const showInviteCode = canSeeInviteCode(userId, projectId, memberships);
  const showDashboardLink = canViewSummary(userId, projectId, memberships);
  const showMemberControls = canManageMembers(userId, projectId, memberships);

  // This member's own digests left today (#48), read alongside the rest.
  // The database function counts only the caller's runs.
  const digestRunsLeftPromise = loadDigestRunsLeft(supabase, projectId);
  const [projectResult, entriesResult, inviteCode, members, plannedResult] =
    await Promise.all([
      supabase
        .from("projects")
        .select("name")
        .eq("id", projectId)
        .maybeSingle()
        .overrideTypes<ProjectRow, { merge: false }>(),
      supabase
        .from("entries")
        .select(
          "id, author_id, entry_date, hours, type, details, link, attendees, decisions, action_items, created_at",
        )
        .eq("project_id", projectId)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .overrideTypes<EntryRow[], { merge: false }>(),
      // Asked for only when the rules say this user may see it. The database
      // function checks the same thing again.
      showInviteCode ? loadInviteCode(supabase, projectId) : null,
      // Who is on the project, for the name on each entry and the contributor
      // filter. Read only after the membership check above; the database
      // function checks the same thing again.
      loadMembers(supabase, projectId),
      // Each contributor's planned hours, for the summary report. Members
      // can read their project's memberships (Row Level Security), so this
      // works for contributors as well as the overseer.
      supabase
        .from("memberships")
        .select("user_id, planned_hours")
        .eq("project_id", projectId)
        .overrideTypes<unknown[], { merge: false }>(),
    ]);
  const digestRunsLeft = await digestRunsLeftPromise;

  if (plannedResult.error) {
    console.error("Loading planned hours failed:", plannedResult.error.message);
  }

  if (entriesResult.error) {
    console.error("Loading entries failed:", entriesResult.error.message);
    return (
      <p className={errorNoticeClass}>The project log could not be loaded.</p>
    );
  }

  // members is null when it could not be loaded: the log is still shown,
  // without names, but no report is offered, since it would be wrong.
  const memberRows = members ?? [];
  // A removed contributor's entries stay, marked "(removed)".
  const authorEmails = new Map(
    memberRows.map((m) => [m.user_id, memberLabel(m)]),
  );
  // The overseer cannot log entries, so is not a contributor to filter by.
  const contributors = memberRows
    .filter((member) => member.role === "contributor")
    .map((member) => ({ id: member.user_id, email: memberLabel(member) }));

  // The filters come from the URL, so they are checked here before they are
  // used. A value that is rejected is not applied, and the form says why.
  const { filters, errors, values } = parseEntryFilters(searchParams, {
    contributorIds: contributors.map((contributor) => contributor.id),
  });

  const allEntries = sortNewestFirst(entriesResult.data);
  const entries = filterEntries(allEntries, filters);
  // Edit and Delete go only on entries the rules let this user change. The
  // entries were read for this project, so that is the project each is in.
  const editableEntryIds = new Set(
    entries
      .filter((entry) =>
        canModifyEntry(
          userId,
          { id: entry.id, projectId, authorId: entry.author_id },
          memberships,
        ),
      )
      .map((entry) => entry.id),
  );
  const nothingMatches = allEntries.length > 0 && entries.length === 0;

  // The reports need every member and the contributors' planned hours. If
  // either could not be loaded, no report is offered, since it would be
  // wrong; the log is still shown.
  const plannedRows = Array.isArray(plannedResult.data)
    ? plannedResult.data
        .map(toPlannedHours)
        .filter((row): row is PlannedHoursRow => row !== null)
    : [];
  const plannedHours = new Map(
    toSummaryMembers(memberRows, plannedRows).map((c) => [
      c.userId,
      c.plannedHours,
    ]),
  );
  const reportMembers =
    members === null || plannedResult.error
      ? null
      : members.map((member) => ({
          userId: member.user_id,
          email: member.email,
          role: member.role,
          plannedHours: plannedHours.get(member.user_id) ?? null,
          ...(member.removed ? { removed: true } : {}),
        }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          {projectResult.data?.name ?? "Your project"}
        </h2>
        {showDashboardLink && (
          <Link href={dashboardPath(projectId)} className={buttonSmallClass}>
            Dashboard: planned and logged hours
          </Link>
        )}
      </div>

      {/* Both roles can download reports, so the control sits at the top,
          above the long log. They are built in the browser from the members
          and every entry read above, after the membership check, so they
          hold nothing this user cannot already see. */}
      <section aria-labelledby="reports" className={cardClass}>
        <h3 id="reports" className={cardTitleClass}>
          Reports
        </h3>
        {reportMembers === null ? (
          <p className={errorNoticeClass}>
            Reports are unavailable because the project&apos;s members could not
            be loaded. Reload the page to try again.
          </p>
        ) : (
          <ReportDownload
            projectName={projectResult.data?.name ?? "Your project"}
            members={reportMembers}
            entries={allEntries}
          />
        )}
      </section>

      {/* Every member, contributor or overseer, can get a digest (#48).
          The action checks the membership again and does all the work on
          the server; a failure stays inside this section. */}
      <section aria-labelledby="project-digest" className={cardClass}>
        <h3 id="project-digest" className={cardTitleClass}>
          Project digest
        </h3>
        <ProjectDigest projectId={projectId} initialRunsLeft={digestRunsLeft} />
      </section>

      {showInviteCode && (
        <section aria-labelledby="invite-code" className={cardClass}>
          <h3 id="invite-code" className={cardTitleClass}>
            Invite code
          </h3>
          {inviteCode ? (
            <>
              <p>
                <code className="rounded-md bg-violet-50 px-3 py-1.5 font-mono text-lg tracking-wider text-violet-900 ring-1 ring-violet-200 select-all ring-inset dark:bg-violet-950 dark:text-violet-100 dark:ring-violet-800">
                  {inviteCode}
                </code>
              </p>
              <p className={mutedClass}>
                Share this code with the people who should join as contributors.
              </p>
            </>
          ) : (
            <p className={errorNoticeClass}>
              The invite code could not be loaded.
            </p>
          )}
          {showMemberControls && <ReplaceInviteCode projectId={projectId} />}
        </section>
      )}

      {showMemberControls && (
        <section aria-labelledby="members" className={cardClass}>
          <h3 id="members" className={cardTitleClass}>
            Contributors
          </h3>
          {members === null ? (
            <p className={errorNoticeClass}>The members could not be loaded.</p>
          ) : (
            <MemberList
              projectId={projectId}
              contributors={members
                .filter((member) => member.role === "contributor")
                .map((member) => ({
                  userId: member.user_id,
                  email: member.email,
                  removed: member.removed,
                }))}
            />
          )}
        </section>
      )}

      {isContributor && (
        <section aria-labelledby="add-entry" className={cardClass}>
          <h3 id="add-entry" className={cardTitleClass}>
            Add an entry
          </h3>
          <EntryForm projectId={projectId} />
        </section>
      )}

      <section aria-labelledby="project-log" className={cardClass}>
        <h3 id="project-log" className={cardTitleClass}>
          Project log
        </h3>
        <EntryFilterForm
          action={projectPath(projectId)}
          contributors={contributors}
          values={values}
          errors={errors}
        />
        {nothingMatches ? (
          <p className={emptyStateClass}>No entries match these filters.</p>
        ) : (
          <EntryList
            entries={entries}
            currentUserId={userId}
            authorEmails={authorEmails}
            editableEntryIds={editableEntryIds}
          />
        )}
      </section>
    </div>
  );
}

async function loadInviteCode(
  supabase: SupabaseClient,
  projectId: string,
): Promise<string | null> {
  const { data, error } = await supabase.rpc("project_invite_code", {
    p_project_id: projectId,
  });
  const inviteCode: unknown = data;

  if (error) console.error("Loading the invite code failed:", error.message);
  return typeof inviteCode === "string" ? inviteCode : null;
}

// The signed-in member's digests left today, or null when it cannot be read.
async function loadDigestRunsLeft(
  supabase: SupabaseClient,
  projectId: string,
): Promise<number | null> {
  // Started before the other reads and awaited after them, so it never
  // rejects: a failure only hides the count.
  try {
    const { data, error } = await supabase.rpc("digest_runs_left", {
      p_project_id: projectId,
    });
    const runsLeft: unknown = data;

    if (error) console.error("Loading digests left failed:", error.message);
    return typeof runsLeft === "number" ? runsLeft : null;
  } catch {
    console.error("Loading digests left failed.");
    return null;
  }
}

// The members of the project, or null when they cannot be loaded.
async function loadMembers(
  supabase: SupabaseClient,
  projectId: string,
): Promise<MemberRow[] | null> {
  const { data, error } = await supabase.rpc("project_members", {
    p_project_id: projectId,
  });
  const rows: unknown = data;

  if (error) {
    console.error("Loading the members failed:", error.message);
    return null;
  }
  if (!Array.isArray(rows)) return [];
  return rows
    .map(toMember)
    .filter((member): member is MemberRow => member !== null);
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ProjectForm } from "@/components/project-form";
import { SignedInBar } from "@/components/signed-in-bar";
import { SIGN_IN_PATH } from "@/lib/auth-routes";
import { projectPath } from "@/lib/project-path";
import { createClient } from "@/utils/supabase/server";
import {
  cardClass,
  cardTitleClass,
  emptyStateClass,
  errorNoticeClass,
  mutedClass,
} from "@/components/ui";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// One membership with its project's name. `projects` is null if the project
// did not come back with the row.
type MembershipRow = {
  project_id: string;
  role: string;
  removed_at?: string | null;
  projects: { name: string } | null;
};

const ROLE_LABELS: Record<string, string> = {
  overseer: "Overseer",
  contributor: "Contributor",
};

// Reads the session cookie, so it must render inside <Suspense> and is never
// cached: the list is per user and has to be fresh after creating or joining.
export async function ProjectList() {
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

  return (
    <div className="flex flex-col gap-6">
      <SignedInBar email={user.email} />

      <section aria-labelledby="your-projects" className={cardClass}>
        <h2 id="your-projects" className={cardTitleClass}>
          Your projects
        </h2>
        {await projects(supabase, user.id)}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="create-project" className={cardClass}>
          <h2 id="create-project" className={cardTitleClass}>
            Create a project
          </h2>
          <p className={mutedClass}>
            You become its overseer and get an invite code to share.
          </p>
          <ProjectForm mode="create" />
        </section>

        <section aria-labelledby="join-project" className={cardClass}>
          <h2 id="join-project" className={cardTitleClass}>
            Join a project
          </h2>
          <p className={mutedClass}>
            Enter the invite code from the project&apos;s overseer to join as a
            contributor.
          </p>
          <ProjectForm mode="join" />
        </section>
      </div>
    </div>
  );
}

async function projects(supabase: SupabaseClient, userId: string) {
  // The user's own memberships, each with its project's name. The role comes
  // from the membership. The invite code is not asked for here.
  const { data, error } = await supabase
    .from("memberships")
    .select("project_id, role, removed_at, projects(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .overrideTypes<MembershipRow[], { merge: false }>();

  if (error) {
    console.error("Loading projects failed:", error.message);
    return (
      <p className={errorNoticeClass}>Your projects could not be loaded.</p>
    );
  }

  // A project the user was removed from (#81) is not listed. Row Level
  // Security normally hides that row already.
  const rows = (data ?? []).filter(
    (row) =>
      row.projects !== null &&
      (row.removed_at === null || row.removed_at === undefined),
  );

  if (rows.length === 0) {
    return (
      <div className={emptyStateClass}>
        <p>You are not a member of a project yet.</p>
        <p className="mt-1">
          Create one below, or join one with an invite code.
        </p>
      </div>
    );
  }

  return (
    <ul aria-labelledby="your-projects" className="flex flex-col gap-2">
      {rows.map((row) => (
        <li
          key={row.project_id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 px-4 py-3 transition-colors hover:border-violet-300 hover:bg-violet-50/40 dark:border-zinc-800 dark:hover:border-violet-800 dark:hover:bg-violet-950/30"
        >
          <Link
            href={projectPath(row.project_id)}
            className="font-medium text-violet-700 hover:underline dark:text-violet-300"
          >
            {row.projects?.name}
          </Link>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {ROLE_LABELS[row.role] ?? row.role}
          </span>
        </li>
      ))}
    </ul>
  );
}

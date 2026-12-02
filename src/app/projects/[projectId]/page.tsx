import { ProjectLog } from "@/app/project-log";
import { AppShell } from "@/components/app-shell";

// The shell is the same for every project. The project in the URL and
// everything about who is signed in are read inside the shell's Suspense
// boundary, so `params` and `searchParams` (the log's filters) are passed
// down without being awaited here.
export default function ProjectPage({
  params,
  searchParams,
}: PageProps<"/projects/[projectId]">) {
  return (
    <AppShell>
      <ProjectLog params={params} searchParams={searchParams} />
    </AppShell>
  );
}

import { OverseerDashboard } from "@/app/overseer-dashboard";
import { AppShell } from "@/components/app-shell";

// The shell is the same for every project. The project in the URL and
// everything about who is signed in are read inside the shell's Suspense
// boundary, so `params` is passed down without being awaited here.
export default function DashboardPage({
  params,
}: PageProps<"/projects/[projectId]/dashboard">) {
  return (
    <AppShell wide>
      <OverseerDashboard params={params} />
    </AppShell>
  );
}

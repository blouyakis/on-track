import Link from "next/link";
import { buttonSecondaryClass } from "@/components/ui";
import { HOME_PATH } from "@/lib/auth-routes";
import { dashboardPath, projectPath } from "@/lib/project-path";

const tabClass =
  "-mb-px inline-block border-b-2 border-transparent px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100";
const currentTabClass =
  "-mb-px inline-block border-b-2 border-violet-600 px-3 py-2 text-sm font-semibold text-violet-800 dark:border-violet-400 dark:text-violet-200";

/** A button-style way back to the list of your projects (#43). */
export function BackToProjects() {
  return (
    <Link href={HOME_PATH} className={`self-start ${buttonSecondaryClass}`}>
      <span aria-hidden="true">← </span>
      Your projects
    </Link>
  );
}

// The tabs of one project's pages. The caller decides `showDashboard` from
// the membership it looked up on the server; the dashboard page checks the
// role again itself.
export function ProjectTabs({
  projectId,
  current,
  showDashboard,
}: {
  projectId: string;
  current: "log" | "dashboard";
  showDashboard: boolean;
}) {
  return (
    <nav aria-label="Project">
      <ul className="flex gap-2 border-b border-zinc-200 dark:border-zinc-800">
        <li>
          <Link
            href={projectPath(projectId)}
            aria-current={current === "log" ? "page" : undefined}
            className={current === "log" ? currentTabClass : tabClass}
          >
            Project log
          </Link>
        </li>
        {showDashboard && (
          <li>
            <Link
              href={dashboardPath(projectId)}
              aria-current={current === "dashboard" ? "page" : undefined}
              className={current === "dashboard" ? currentTabClass : tabClass}
            >
              Dashboard
              <span className="sr-only">: planned and logged hours</span>
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

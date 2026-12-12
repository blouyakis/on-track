import { AppTitle } from "@/components/app-title";
import { MainNav } from "@/components/main-nav";

// The band across the top of the app panel: the logo, "OnTrack" and the
// tagline, and on signed-in pages the main menu. It reads nothing about the
// visitor, so it stays static.
export function SiteHeader({ nav = false }: { nav?: boolean }) {
  return (
    <header className="flex flex-col gap-3 border-b border-zinc-200 bg-white px-4 py-4 sm:px-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <AppTitle />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A shared contribution log for teams.
        </p>
      </div>
      {nav && <MainNav />}
    </header>
  );
}

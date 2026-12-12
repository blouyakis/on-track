import { AppTitle } from "@/components/app-title";

// The band across the top of every page: the logo, "OnTrack" and the
// tagline. It reads nothing about the visitor, so it stays static.
export function SiteHeader({ width }: { width: string }) {
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div
        className={`mx-auto flex w-full ${width} flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-4 sm:px-6`}
      >
        <AppTitle />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A shared contribution log for teams.
        </p>
      </div>
    </header>
  );
}

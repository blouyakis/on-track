import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { cardClass } from "@/components/ui";

// The frame every signed-in page shares. It is static: whatever depends on
// who is signed in, or on the URL, goes in `children` and streams in through
// the Suspense boundary. `wide` gives the dashboard's table more room.
export function AppShell({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const width = wide ? "max-w-5xl" : "max-w-3xl";
  return (
    <>
      <SiteHeader width={width} />
      <main
        className={`mx-auto flex w-full ${width} flex-1 flex-col gap-6 px-4 py-8 sm:px-6`}
      >
        <Suspense fallback={<LoadingCards />}>{children}</Suspense>
      </main>
    </>
  );
}

// Placeholder cards while a page's data streams in. Screen readers hear
// "Loading…" once; the shapes are hidden from them.
function LoadingCards() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading…</span>
      {[0, 1].map((card) => (
        <div key={card} aria-hidden="true" className={cardClass}>
          <div className="h-5 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-full animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
        </div>
      ))}
    </div>
  );
}

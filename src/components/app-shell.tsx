import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";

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
        <Suspense
          fallback={
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading…</p>
          }
        >
          {children}
        </Suspense>
      </main>
    </>
  );
}

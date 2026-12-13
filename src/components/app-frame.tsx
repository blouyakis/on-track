import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";

const PANEL_WIDTHS = { narrow: "sm:max-w-md", wide: "sm:max-w-5xl" } as const;

// The bordered panel the whole app sits in (#43): the header, the menu on
// signed-in pages, and the page itself.
export function AppFrame({
  children,
  nav = false,
  panel = "wide",
}: {
  children: ReactNode;
  nav?: boolean;
  panel?: keyof typeof PANEL_WIDTHS;
}) {
  return (
    <div
      className={`mx-3 my-3 flex flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 shadow-sm sm:mx-auto sm:my-8 sm:w-full ${PANEL_WIDTHS[panel]} dark:border-zinc-800 dark:bg-zinc-950`}
    >
      <SiteHeader nav={nav} />
      {children}
    </div>
  );
}

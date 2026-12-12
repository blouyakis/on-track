"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { HOME_PATH } from "@/lib/auth-routes";

const ACCOUNT = "/account";

// The menu on every signed-in page. It only reads the URL, to mark where
// you are; nothing about who is signed in.
const ITEMS = [
  { href: HOME_PATH, label: "Your projects" },
  { href: ACCOUNT, label: "Account" },
] as const;

// A project's pages sit under "Your projects".
function isCurrent(href: string, pathname: string): boolean {
  if (href === HOME_PATH) {
    return pathname === HOME_PATH || pathname.startsWith("/projects/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const itemClass =
  "rounded-md px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";
const currentClass =
  "rounded-md bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-800 ring-1 ring-violet-200 ring-inset dark:bg-violet-950 dark:text-violet-200 dark:ring-violet-800";

// The URL is request data, so the marked menu waits in a Suspense boundary;
// until then the same links show unmarked.
export function MainNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-1">
        {ITEMS.map(({ href, label }) => {
          const current = pathname !== null && isCurrent(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={current ? currentClass : itemClass}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

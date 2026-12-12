import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import {
  cardClass,
  cardTitleClass,
  linkClass,
  mutedClass,
} from "@/components/ui";
import { HOME_PATH } from "@/lib/auth-routes";

// Any address the app does not have.
export default function NotFound() {
  return (
    <>
      <SiteHeader width="max-w-3xl" />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6">
        <section className={cardClass}>
          <h2 className={cardTitleClass}>Page not found</h2>
          <p className={mutedClass}>There is nothing at this address.</p>
          <Link href={HOME_PATH} className={`self-start ${linkClass}`}>
            Go to your projects
          </Link>
        </section>
      </main>
    </>
  );
}

"use client";

import {
  buttonPrimaryClass,
  cardClass,
  cardTitleClass,
  mutedClass,
} from "@/components/ui";

// Shown when a page fails in a way it does not handle itself. It never shows
// the error's message: that can hold server details, or text from an entry.
// The server has already logged what it needs.
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6">
      <section role="alert" className={cardClass}>
        <h2 className={cardTitleClass}>Something went wrong</h2>
        <p className={mutedClass}>
          This page could not be shown. Try again, or come back in a moment.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className={`self-start ${buttonPrimaryClass}`}
        >
          Try again
        </button>
      </section>
    </main>
  );
}

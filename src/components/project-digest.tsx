"use client";

import { useState, useTransition } from "react";
import { initialDigestState, type DigestState } from "@/app/digest-state";
import { requestProjectDigest } from "@/components/request-digest";

const mutedClass = "text-sm text-zinc-600 dark:text-zinc-400";
const errorClass = "text-sm text-red-700 dark:text-red-400";

const FAILED_MESSAGE = "The digest could not be made. Try again.";

const cellClass = "px-2 py-1 text-left";
const numberClass = "px-2 py-1 text-right tabular-nums";

const hoursText = (hours: number | null): string =>
  hours === null ? "Not set" : String(hours);

function runsLeftText(runsLeft: number): string {
  return `${runsLeft} ${runsLeft === 1 ? "digest" : "digests"} left today`;
}

// The project digest (#48): a short AI-written summary of the last 7 days.
// Everything is decided on the server; this only asks and shows the answer.
// A failure stays inside this section, so the rest of the page keeps
// working. The digest is shown here only and is not saved.
export function ProjectDigest({
  projectId,
  initialRunsLeft,
}: {
  projectId: string;
  // This member's own digests left today, or null if it could not be read.
  initialRunsLeft: number | null;
}) {
  const [state, setState] = useState<DigestState>(initialDigestState);
  const [runsLeft, setRunsLeft] = useState<number | null>(initialRunsLeft);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      let next: DigestState;
      try {
        next = await requestProjectDigest(projectId);
      } catch {
        next = {
          ...initialDigestState,
          status: "error",
          message: FAILED_MESSAGE,
        };
      }
      setState(next);
      if (next.runsLeft !== null) setRunsLeft(next.runsLeft);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className={mutedClass}>
        A short summary of the last 7 days, written by an AI model. To write it,
        the text of the recent entries is sent to an external AI provider.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleClick}
          disabled={pending || runsLeft === 0}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Get digest
        </button>
        {runsLeft !== null && (
          <span className={mutedClass}>{runsLeftText(runsLeft)}</span>
        )}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {pending && <p className={mutedClass}>Writing the digest…</p>}

        {!pending && (state.status === "error" || state.status === "limit") && (
          <p role="alert" className={errorClass}>
            {state.message}
          </p>
        )}

        {!pending && state.status === "empty" && (
          <p className={mutedClass}>{state.message}</p>
        )}

        {!pending && state.status === "ready" && state.digest !== null && (
          <>
            {state.notice && <p className={mutedClass}>{state.notice}</p>}
            <div className="whitespace-pre-line rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800">
              {state.digest}
            </div>
            {/* The numbers come from the server, the same as the overseer
                dashboard, never from the model's text. */}
            {state.hours && state.hours.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="mb-1 text-left font-medium">
                    Planned and logged hours, all time
                  </caption>
                  <thead className={mutedClass}>
                    <tr>
                      <th scope="col" className={cellClass}>
                        Contributor
                      </th>
                      <th scope="col" className={numberClass}>
                        Planned
                      </th>
                      <th scope="col" className={numberClass}>
                        Logged
                      </th>
                      <th scope="col" className={numberClass}>
                        Planned minus logged
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.hours.map((row) => (
                      <tr key={row.member}>
                        <th scope="row" className={cellClass}>
                          {row.member}
                        </th>
                        <td className={numberClass}>
                          {hoursText(row.plannedHours)}
                        </td>
                        <td className={numberClass}>{row.loggedHours}</td>
                        <td className={numberClass}>
                          {hoursText(row.plannedMinusLogged)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

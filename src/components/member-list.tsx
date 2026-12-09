"use client";

import { useActionState, useId, useState } from "react";
import { initialMemberActionState } from "@/app/member-action-state";
import { removeMember } from "@/app/member-actions";
import { memberLabel } from "@/lib/member-label";

const buttonClass =
  "rounded-md border border-zinc-300 px-3 py-1 text-sm font-medium disabled:opacity-60 dark:border-zinc-700";
const dangerClass =
  "rounded-md bg-red-700 px-3 py-1 text-sm font-medium text-white disabled:opacity-60";
const hintClass = "text-sm text-zinc-600 dark:text-zinc-400";
const errorClass = "text-sm text-red-700 dark:text-red-400";

export type ListedContributor = {
  userId: string;
  email: string;
  removed: boolean;
};

// The project's contributors, for the overseer, with a Remove button on
// each current one. Removed contributors stay in the list, marked
// "(removed)", because their entries stay in the log.
export function MemberList({
  projectId,
  contributors,
}: {
  projectId: string;
  contributors: readonly ListedContributor[];
}) {
  if (contributors.length === 0) {
    return <p className={hintClass}>No contributors have joined yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {contributors.map((contributor) => (
        // Keyed by user, so a message stays after the page refreshes.
        <MemberRow
          key={contributor.userId}
          projectId={projectId}
          contributor={contributor}
        />
      ))}
    </ul>
  );
}

function MemberRow({
  projectId,
  contributor,
}: {
  projectId: string;
  contributor: ListedContributor;
}) {
  const [state, formAction, pending] = useActionState(
    removeMember.bind(null, projectId, contributor.userId),
    initialMemberActionState,
  );
  const [confirming, setConfirming] = useState(false);
  const checkboxId = `${useId()}-replace-code`;
  const { email } = contributor;

  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <span>{memberLabel(contributor)}</span>
        {!contributor.removed && !confirming && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(true)}
            aria-label={`Remove ${email}`}
            className={buttonClass}
          >
            Remove
          </button>
        )}
      </div>

      {!contributor.removed && confirming && (
        <form
          action={formAction}
          onSubmit={() => setConfirming(false)}
          className="flex flex-col gap-2 rounded-md border border-zinc-300 p-3 dark:border-zinc-700"
        >
          <p className="text-sm">
            Remove {email}? They lose access to this project at once. Their
            entries stay in the log, marked as from a removed member.{" "}
            <strong>They can rejoin with the current invite code</strong>,
            unless you also replace it.
          </p>
          <div className="flex items-center gap-2">
            <input id={checkboxId} type="checkbox" name="replace_code" />
            <label htmlFor={checkboxId} className="text-sm">
              Also replace the invite code so they cannot rejoin
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              aria-label={`Confirm removing ${email}`}
              className={dangerClass}
            >
              Remove
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={buttonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {pending && <p className={hintClass}>Removing…</p>}
      {!pending && state.status === "error" && (
        <p role="alert" className={errorClass}>
          {state.message}
        </p>
      )}
      {!pending && state.status === "done" && (
        <p role="status" className={hintClass}>
          {state.message}
        </p>
      )}
    </li>
  );
}

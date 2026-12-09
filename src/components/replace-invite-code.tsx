"use client";

import { useActionState, useState } from "react";
import { initialMemberActionState } from "@/app/member-action-state";
import { replaceInviteCode } from "@/app/member-actions";

const buttonClass =
  "rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium disabled:opacity-60 dark:border-zinc-700";
const dangerClass =
  "rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60";
const hintClass = "text-sm text-zinc-600 dark:text-zinc-400";
const errorClass = "text-sm text-red-700 dark:text-red-400";

// "Replace code" on the project page, for the overseer. It asks first,
// because everyone who has the current code can no longer join with it. The
// server action checks the membership itself.
export function ReplaceInviteCode({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(
    replaceInviteCode.bind(null, projectId),
    initialMemberActionState,
  );
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      {confirming ? (
        <form
          action={formAction}
          onSubmit={() => setConfirming(false)}
          className="flex flex-col gap-2 rounded-md border border-zinc-300 p-3 dark:border-zinc-700"
        >
          <p className="text-sm">
            Replace the invite code? The current code stops working at once.
            Share the new code with anyone who still needs to join.
          </p>
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={dangerClass}>
              Replace the code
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
      ) : (
        <p>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(true)}
            className={buttonClass}
          >
            Replace code
          </button>
        </p>
      )}

      {pending && <p className={hintClass}>Replacing the code…</p>}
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
    </div>
  );
}

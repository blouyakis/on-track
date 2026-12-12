"use client";

import { useActionState, useState } from "react";
import { initialMemberActionState } from "@/app/member-action-state";
import { replaceInviteCode } from "@/app/member-actions";
import {
  buttonDangerSmallClass,
  buttonSmallClass,
  errorClass,
  hintClass,
  panelClass,
} from "@/components/ui";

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
          className={panelClass}
        >
          <p className="text-sm">
            Replace the invite code? The current code stops working at once.
            Share the new code with anyone who still needs to join.
          </p>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className={buttonDangerSmallClass}
            >
              Replace the code
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={buttonSmallClass}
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
            className={buttonSmallClass}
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

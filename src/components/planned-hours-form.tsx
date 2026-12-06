"use client";

import { useActionState, useId } from "react";
import { setPlannedHours } from "@/app/dashboard-actions";
import { initialPlannedHoursFormState } from "@/app/planned-hours-form-state";
import { MAX_PLANNED_HOURS } from "@/lib/planned-hours";

const fieldClass =
  "w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const hintClass = "text-xs text-zinc-600 dark:text-zinc-400";
const errorClass = "text-xs text-red-700 dark:text-red-400";

type PlannedHoursFormProps = {
  projectId: string;
  contributorId: string;
  // Who the planned hours are for, so each field has its own name.
  contributorEmail: string;
  plannedHours: number | null;
};

// One contributor's planned hours on the overseer dashboard. The checks in
// the browser (min, max, step) are for convenience; the server action
// validates every submission again and checks the membership itself.
export function PlannedHoursForm({
  projectId,
  contributorId,
  contributorEmail,
  plannedHours,
}: PlannedHoursFormProps) {
  // The project and contributor are bound to the action, so the form still
  // posts before JavaScript has loaded. The action treats both as a request.
  const [state, formAction, pending] = useActionState(
    setPlannedHours.bind(null, projectId, contributorId),
    initialPlannedHoursFormState(plannedHours),
  );

  const id = useId();
  const fieldId = `${id}-field`;
  const errorId = `${id}-error`;

  return (
    <form action={formAction} className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <label htmlFor={fieldId} className="sr-only">
          Planned hours for {contributorEmail}
        </label>
        <input
          id={fieldId}
          type="number"
          name="planned_hours"
          min={0}
          max={MAX_PLANNED_HOURS}
          step={0.01}
          inputMode="decimal"
          placeholder="Not set"
          defaultValue={state.value}
          aria-invalid={state.fieldError ? true : undefined}
          aria-describedby={state.fieldError ? errorId : undefined}
          className={fieldClass}
        />
        <button
          type="submit"
          disabled={pending}
          aria-label={`Save planned hours for ${contributorEmail}`}
          className="rounded-md bg-zinc-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Save
        </button>
      </div>

      {state.fieldError && (
        <p id={errorId} className={errorClass}>
          {state.fieldError}
        </p>
      )}
      {pending && <p className={hintClass}>Saving…</p>}
      {!pending && state.status === "error" && state.message && (
        <p role="alert" className={errorClass}>
          {state.message}
        </p>
      )}
      {!pending && state.status === "saved" && (
        <p role="status" className={hintClass}>
          {state.message}
        </p>
      )}
    </form>
  );
}

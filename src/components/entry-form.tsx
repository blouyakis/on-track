"use client";

import { useActionState, useEffect, useState } from "react";
import { createEntry, updateEntry } from "@/app/actions";
import {
  initialEntryFormState,
  type EntryFormState,
  type EntryFormValues,
} from "@/app/entry-form-state";
import type { EntryRow } from "@/components/entry-list";
import {
  ENTRY_TYPES,
  ENTRY_TYPE_LABELS,
  isEntryType,
  isMeetingStyleType,
} from "@/lib/entry-types";
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
  errorClass as sharedErrorClass,
  fieldClass,
  labelClass as sharedLabelClass,
} from "@/components/ui";

const labelClass = `flex flex-col gap-1 ${sharedLabelClass}`;
const errorClass = `${sharedErrorClass} font-normal`;

// Adding an entry to a project, or editing one entry.
type EntryFormProps =
  | { projectId: string; entry?: never; onSaved?: never; onCancel?: never }
  | {
      entry: EntryRow;
      projectId?: never;
      // Called once the server has saved the changes.
      onSaved?: () => void;
      // When given, the form shows a Cancel button that calls it.
      onCancel?: () => void;
    };

// What the edit form starts with: the entry as it is saved.
function valuesOf(entry: EntryRow): EntryFormValues {
  return {
    date: entry.entry_date,
    hours: String(entry.hours),
    details: entry.details,
    link: entry.link ?? "",
    attendees: entry.attendees ?? "",
    decisions: entry.decisions ?? "",
    action_items: entry.action_items ?? "",
  };
}

export function EntryForm({
  projectId,
  entry,
  onSaved,
  onCancel,
}: EntryFormProps) {
  const [type, setType] = useState(entry?.type ?? "");

  // The server action is passed through with only the project, or the entry,
  // bound to it, so the form still posts before JavaScript has loaded. The
  // action treats either id as a request and checks the membership itself.
  const [state, formAction, pending] = useActionState(
    entry
      ? updateEntry.bind(null, entry.id)
      : createEntry.bind(null, projectId),
    initialEntryFormState,
  );

  // React resets the uncontrolled fields after the action. The type is
  // controlled, so clear it here when a new success result arrives.
  const [handledState, setHandledState] = useState<EntryFormState>(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "success" && !entry) setType("");
  }

  // Telling the caller changes its state, so it happens after rendering.
  useEffect(() => {
    if (state.status === "success") onSaved?.();
  }, [state, onSaved]);

  const showMeetingFields = isEntryType(type) && isMeetingStyleType(type);
  // On an error the server sends back what was typed; before that, an edit
  // form starts with the entry's saved values.
  const { fieldErrors } = state;
  const values = state.values ?? (entry ? valuesOf(entry) : null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          Date
          <input
            type="date"
            name="date"
            aria-invalid={fieldErrors.date ? true : undefined}
            required
            defaultValue={values?.date}
            className={fieldClass}
          />
          {fieldErrors.date && (
            <span className={errorClass}>{fieldErrors.date}</span>
          )}
        </label>

        <label className={labelClass}>
          Hours
          <input
            type="number"
            name="hours"
            aria-invalid={fieldErrors.hours ? true : undefined}
            step="0.01"
            min="0.01"
            max="24"
            required
            defaultValue={values?.hours}
            className={fieldClass}
          />
          {fieldErrors.hours && (
            <span className={errorClass}>{fieldErrors.hours}</span>
          )}
        </label>

        <label className={labelClass}>
          Type
          <select
            name="type"
            aria-invalid={fieldErrors.type ? true : undefined}
            required
            value={type}
            onChange={(event) => setType(event.target.value)}
            className={fieldClass}
          >
            <option value="">Choose a type</option>
            {ENTRY_TYPES.map((entryType) => (
              <option key={entryType} value={entryType}>
                {ENTRY_TYPE_LABELS[entryType]}
              </option>
            ))}
          </select>
          {fieldErrors.type && (
            <span className={errorClass}>{fieldErrors.type}</span>
          )}
        </label>
      </div>

      <label className={labelClass}>
        Details
        <textarea
          name="details"
          aria-invalid={fieldErrors.details ? true : undefined}
          rows={3}
          required
          defaultValue={values?.details}
          className={fieldClass}
        />
        {fieldErrors.details && (
          <span className={errorClass}>{fieldErrors.details}</span>
        )}
      </label>

      <label className={labelClass}>
        Link (optional)
        <input
          type="url"
          name="link"
          aria-invalid={fieldErrors.link ? true : undefined}
          placeholder="https://"
          defaultValue={values?.link}
          className={fieldClass}
        />
        {fieldErrors.link && (
          <span className={errorClass}>{fieldErrors.link}</span>
        )}
      </label>

      {showMeetingFields && (
        <>
          <label className={labelClass}>
            Attendees
            <input
              type="text"
              name="attendees"
              defaultValue={values?.attendees}
              className={fieldClass}
            />
          </label>

          <label className={labelClass}>
            Decisions made
            <textarea
              name="decisions"
              rows={2}
              defaultValue={values?.decisions}
              className={fieldClass}
            />
          </label>

          <label className={labelClass}>
            Action items
            <textarea
              name="action_items"
              rows={2}
              defaultValue={values?.action_items}
              className={fieldClass}
            />
          </label>
        </>
      )}

      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className={buttonPrimaryClass}>
          {entry ? "Save changes" : "Add entry"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className={buttonSecondaryClass}
          >
            Cancel
          </button>
        )}
        <p aria-live="polite" className="text-sm">
          {pending ? "Saving…" : state.message}
        </p>
      </div>
    </form>
  );
}

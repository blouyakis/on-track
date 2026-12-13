"use client";

import { useActionState, useState, type ReactNode } from "react";
import { deleteEntry } from "@/app/actions";
import { initialEntryDeleteState } from "@/app/entry-form-state";
import { EntryForm } from "@/components/entry-form";
import type { EntryRow } from "@/components/entry-list";
import { buttonDangerSmallClass, buttonSmallClass } from "@/components/ui";

// Edit and Delete for one entry. The list renders these only on entries the
// server says the user may change; the actions check the same rule again,
// so hiding them is never the only protection.
export function EntryControls({
  entry,
  children,
}: {
  entry: EntryRow;
  // The entry as the log shows it, replaced by the edit form while editing.
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteEntry.bind(null, entry.id),
    initialEntryDeleteState,
  );

  if (editing) {
    return (
      <EntryForm
        entry={entry}
        onSaved={() => setEditing(false)}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <>
      {children}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {confirming ? (
          <form action={deleteAction} className="flex items-center gap-2">
            <span className="text-sm font-medium">Delete this entry?</span>
            <button
              type="submit"
              disabled={deleting}
              className={buttonDangerSmallClass}
            >
              Yes, delete
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={buttonSmallClass}
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={buttonSmallClass}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={buttonSmallClass}
            >
              Delete
            </button>
          </>
        )}
        <p aria-live="polite" className="text-sm">
          {deleting ? "Deleting…" : deleteState.message}
        </p>
      </div>
    </>
  );
}

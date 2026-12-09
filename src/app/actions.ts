"use server";

import { refresh } from "next/cache";
import type {
  EntryDeleteState,
  EntryFormState,
  EntryFormValues,
} from "@/app/entry-form-state";
import { isMeetingStyleType } from "@/lib/entry-types";
import {
  todayForEntries,
  validateEntry,
  type EntryFieldError,
  type ValidEntry,
} from "@/lib/entry-validation";
import { canModifyEntry, type Membership } from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";

type MembershipRow = { project_id: string; role: string };

// The Supabase client is not typed against the schema yet, so the row is
// checked here instead of being trusted. A removed membership (#81) is no
// membership; Row Level Security normally hides it already.
function toMembership(row: unknown): MembershipRow | null {
  if (typeof row !== "object" || row === null) return null;
  const { project_id, role, removed_at } = row as Record<string, unknown>;
  if (removed_at !== null && removed_at !== undefined) return null;
  return typeof project_id === "string" && typeof role === "string"
    ? { project_id, role }
    : null;
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// The signed-in user's membership in one project, looked up on the server,
// or null when they have none.
async function loadMembership(
  supabase: SupabaseClient,
  userId: string,
  projectId: string,
): Promise<MembershipRow | null> {
  const { data } = await supabase
    .from("memberships")
    .select("project_id, role, removed_at")
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .limit(1)
    .maybeSingle();
  return toMembership(data);
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function textOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

// What the entry form posts, as raw text. The type is kept apart because it
// is not sent back to the form on an error.
function readEntryForm(formData: FormData): {
  type: string;
  values: EntryFormValues;
} {
  return {
    type: text(formData, "type"),
    values: {
      date: text(formData, "date"),
      hours: text(formData, "hours"),
      details: text(formData, "details"),
      link: text(formData, "link"),
      attendees: text(formData, "attendees"),
      decisions: text(formData, "decisions"),
      action_items: text(formData, "action_items"),
    },
  };
}

function failureWith(values: EntryFormValues) {
  return (
    message: string | null,
    fieldErrors: EntryFormState["fieldErrors"] = {},
  ): EntryFormState => ({ status: "error", message, fieldErrors, values });
}

function fieldErrorsFrom(
  errors: readonly EntryFieldError[],
): EntryFormState["fieldErrors"] {
  const fieldErrors: EntryFormState["fieldErrors"] = {};
  for (const { field, message } of errors) {
    fieldErrors[field] = message;
  }
  return fieldErrors;
}

// The entry's own columns. Only meeting-style types keep attendees,
// decisions and action items.
function entryColumns(entry: ValidEntry, values: EntryFormValues) {
  const isMeeting = isMeetingStyleType(entry.type);
  return {
    entry_date: entry.date,
    hours: entry.hours,
    type: entry.type,
    details: entry.details,
    link: entry.link,
    attendees: isMeeting ? textOrNull(values.attendees) : null,
    decisions: isMeeting ? textOrNull(values.decisions) : null,
    action_items: isMeeting ? textOrNull(values.action_items) : null,
  };
}

// `projectId` is bound by the entry form and says which project the entry is
// for. It comes from the client, so it is only a request: the membership
// looked up below decides whether the user may add to that project.
export async function createEntry(
  projectId: string,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const { type, values } = readEntryForm(formData);
  const failure = failureWith(values);

  // 1. Who is asking? Never assume the page already checked.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return failure("Sign in to add an entry.");
  }

  // 2. The role comes from the user's membership in the requested project,
  //    looked up here. Nothing about the project or the role is read from
  //    the form. No membership, no entry.
  const membership = await loadMembership(supabase, user.id, projectId);
  if (!membership || membership.role !== "contributor") {
    return failure("Only contributors on a project can add entries.");
  }

  // 3. The entry validation rules from the PRD, run here whatever the form
  //    already checked. "Today" is the date at UTC+14.
  const result = validateEntry(
    { ...values, type },
    todayForEntries(new Date()),
  );
  if (!result.ok) {
    return failure(null, fieldErrorsFrom(result.errors));
  }

  // 4. Only meeting-style types keep attendees, decisions and action items.
  const { error } = await supabase.from("entries").insert({
    project_id: membership.project_id,
    author_id: user.id,
    ...entryColumns(result.entry, values),
  });

  if (error) {
    // Details stay in the server log; the user gets a generic message.
    console.error("Saving an entry failed:", error.message);
    return failure(
      "The entry could not be saved. Check the fields and try again.",
    );
  }

  refresh();
  return {
    status: "success",
    message: "Entry added.",
    fieldErrors: {},
    values: null,
  };
}

// The same answer for an entry that does not exist, one Row Level Security
// hides, and one the user may read but not change.
const CANNOT_CHANGE_ENTRY =
  "This entry does not exist, or you cannot change it.";

// The entry id comes from the client, so it is only a request. The entry is
// read as this user sees it, the membership in its project is looked up
// here, and the visibility rule in src/lib/ decides.
async function mayModifyEntry(
  supabase: SupabaseClient,
  userId: string,
  entryId: string,
): Promise<boolean> {
  const { data: entryData } = await supabase
    .from("entries")
    .select("id, project_id, author_id")
    .eq("id", entryId)
    .maybeSingle();
  const entry: unknown = entryData;
  if (typeof entry !== "object" || entry === null) return false;
  const { id, project_id, author_id } = entry as Record<string, unknown>;
  if (
    typeof id !== "string" ||
    typeof project_id !== "string" ||
    typeof author_id !== "string"
  ) {
    return false;
  }

  const membership = await loadMembership(supabase, userId, project_id);
  const memberships: Membership[] =
    membership &&
    (membership.role === "contributor" || membership.role === "overseer")
      ? [{ userId, projectId: membership.project_id, role: membership.role }]
      : [];

  return canModifyEntry(
    userId,
    { id, projectId: project_id, authorId: author_id },
    memberships,
  );
}

// `entryId` is bound by the edit form. Only the entry's own fields are sent
// to the database: never its project or its author.
export async function updateEntry(
  entryId: string,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const { type, values } = readEntryForm(formData);
  const failure = failureWith(values);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return failure("Sign in to edit an entry.");
  }

  if (!(await mayModifyEntry(supabase, user.id, entryId))) {
    return failure(CANNOT_CHANGE_ENTRY);
  }

  const result = validateEntry(
    { ...values, type },
    todayForEntries(new Date()),
  );
  if (!result.ok) {
    return failure(null, fieldErrorsFrom(result.errors));
  }

  const { data, error } = await supabase
    .from("entries")
    .update(entryColumns(result.entry, values))
    .eq("id", entryId)
    .eq("author_id", user.id)
    .select("id");

  if (error) {
    console.error("Updating an entry failed:", error.message);
    return failure(
      "The entry could not be saved. Check the fields and try again.",
    );
  }
  // Row Level Security hides a row the user may not change, so an update
  // that matched nothing is reported, not treated as saved.
  if (!Array.isArray(data) || data.length === 0) {
    return failure(CANNOT_CHANGE_ENTRY);
  }

  refresh();
  return {
    status: "success",
    message: "Entry updated.",
    fieldErrors: {},
    values: null,
  };
}

// `entryId` is bound by the entry's delete control, after the user has
// confirmed. It is only a request; nothing is read from the form.
export async function deleteEntry(
  entryId: string,
  // useActionState passes the previous state first; this action needs none.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _previous: EntryDeleteState,
): Promise<EntryDeleteState> {
  const failure = (message: string): EntryDeleteState => ({
    status: "error",
    message,
  });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return failure("Sign in to delete an entry.");
  }

  if (!(await mayModifyEntry(supabase, user.id, entryId))) {
    return failure(CANNOT_CHANGE_ENTRY);
  }

  const { data, error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("author_id", user.id)
    .select("id");

  if (error) {
    console.error("Deleting an entry failed:", error.message);
    return failure("The entry could not be deleted. Try again.");
  }
  if (!Array.isArray(data) || data.length === 0) {
    return failure(CANNOT_CHANGE_ENTRY);
  }

  refresh();
  return { status: "success", message: "Entry deleted." };
}

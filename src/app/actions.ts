"use server";

import { refresh } from "next/cache";
import type { EntryFormState, EntryFormValues } from "@/app/entry-form-state";
import { isMeetingStyleType } from "@/lib/entry-types";
import { todayForEntries, validateEntry } from "@/lib/entry-validation";
import { createClient } from "@/utils/supabase/server";

type MembershipRow = { project_id: string; role: string };

// The Supabase client is not typed against the schema yet, so the row is
// checked here instead of being trusted.
function toMembership(row: unknown): MembershipRow | null {
  if (typeof row !== "object" || row === null) return null;
  const { project_id, role } = row as Record<string, unknown>;
  return typeof project_id === "string" && typeof role === "string"
    ? { project_id, role }
    : null;
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function textOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

// `projectId` is bound by the entry form and says which project the entry is
// for. It comes from the client, so it is only a request: the membership
// looked up below decides whether the user may add to that project.
export async function createEntry(
  projectId: string,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const type = text(formData, "type");
  const values: EntryFormValues = {
    date: text(formData, "date"),
    hours: text(formData, "hours"),
    details: text(formData, "details"),
    link: text(formData, "link"),
    attendees: text(formData, "attendees"),
    decisions: text(formData, "decisions"),
    action_items: text(formData, "action_items"),
  };

  const failure = (
    message: string | null,
    fieldErrors: EntryFormState["fieldErrors"] = {},
  ): EntryFormState => ({ status: "error", message, fieldErrors, values });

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
  const { data } = await supabase
    .from("memberships")
    .select("project_id, role")
    .eq("user_id", user.id)
    .eq("project_id", projectId)
    .limit(1)
    .maybeSingle();
  const membership = toMembership(data);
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
    const fieldErrors: EntryFormState["fieldErrors"] = {};
    for (const { field, message } of result.errors) {
      fieldErrors[field] = message;
    }
    return failure(null, fieldErrors);
  }
  const entry = result.entry;

  // 4. Only meeting-style types keep attendees, decisions and action items.
  const isMeeting = isMeetingStyleType(entry.type);
  const { error } = await supabase.from("entries").insert({
    project_id: membership.project_id,
    author_id: user.id,
    entry_date: entry.date,
    hours: entry.hours,
    type: entry.type,
    details: entry.details,
    link: entry.link,
    attendees: isMeeting ? textOrNull(values.attendees) : null,
    decisions: isMeeting ? textOrNull(values.decisions) : null,
    action_items: isMeeting ? textOrNull(values.action_items) : null,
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

// `entryId` is bound by the edit form. Only the entry's own fields are sent
// to the database: never its project or its author.
export async function updateEntry(
  entryId: string,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const type = text(formData, "type");
  const values: EntryFormValues = {
    date: text(formData, "date"),
    hours: text(formData, "hours"),
    details: text(formData, "details"),
    link: text(formData, "link"),
    attendees: text(formData, "attendees"),
    decisions: text(formData, "decisions"),
    action_items: text(formData, "action_items"),
  };

  const failure = (
    message: string | null,
    fieldErrors: EntryFormState["fieldErrors"] = {},
  ): EntryFormState => ({ status: "error", message, fieldErrors, values });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return failure("Sign in to edit an entry.");
  }

  const result = validateEntry(
    { ...values, type },
    todayForEntries(new Date()),
  );
  if (!result.ok) {
    const fieldErrors: EntryFormState["fieldErrors"] = {};
    for (const { field, message } of result.errors) {
      fieldErrors[field] = message;
    }
    return failure(null, fieldErrors);
  }
  const entry = result.entry;

  const isMeeting = isMeetingStyleType(entry.type);
  const { data, error } = await supabase
    .from("entries")
    .update({
      entry_date: entry.date,
      hours: entry.hours,
      type: entry.type,
      details: entry.details,
      link: entry.link,
      attendees: isMeeting ? textOrNull(values.attendees) : null,
      decisions: isMeeting ? textOrNull(values.decisions) : null,
      action_items: isMeeting ? textOrNull(values.action_items) : null,
    })
    .eq("id", entryId)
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
    return failure("This entry does not exist, or you cannot change it.");
  }

  refresh();
  return {
    status: "success",
    message: "Entry updated.",
    fieldErrors: {},
    values: null,
  };
}

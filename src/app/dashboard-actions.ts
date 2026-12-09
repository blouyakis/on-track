"use server";

import { refresh } from "next/cache";
import type { PlannedHoursFormState } from "@/app/planned-hours-form-state";
import { parsePlannedHours } from "@/lib/planned-hours";
import { loadMemberships } from "@/app/membership-lookup";
import { canSetPlannedHours } from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";

const NOT_ALLOWED_MESSAGE =
  "Only the project's overseer can set a contributor's planned hours.";
const SAVE_FAILED_MESSAGE = "The planned hours could not be saved. Try again.";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function formError(value: string, message: string): PlannedHoursFormState {
  return { status: "error", message, fieldError: null, value };
}

function fieldError(value: string, message: string): PlannedHoursFormState {
  return { status: "error", message: null, fieldError: message, value };
}

// Sets, or clears, one contributor's planned hours. The project and the
// contributor are bound by the dashboard; both are treated as a request
// only. Who is asking comes from the session, and whether they may comes
// from the memberships looked up here.
export async function setPlannedHours(
  projectId: string,
  contributorId: string,
  _previous: PlannedHoursFormState,
  formData: FormData,
): Promise<PlannedHoursFormState> {
  const typed = text(formData, "planned_hours");

  // 1. Who is asking? Never assume the page already checked.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return formError(typed, "Sign in to set planned hours.");

  // 2. Only the project's overseer, and only for one of its contributors.
  const memberships =
    projectId && contributorId
      ? await loadMemberships(supabase, projectId, [user.id, contributorId])
      : [];
  if (!canSetPlannedHours(user.id, projectId, contributorId, memberships)) {
    return formError(typed, NOT_ALLOWED_MESSAGE);
  }

  // 3. The planned-hours rules, run here whatever the form already checked.
  const parsed = parsePlannedHours(typed);
  if (!parsed.ok) return fieldError(typed, parsed.message);

  // 4. The database function checks the overseer and the limits again.
  const { data, error } = await supabase.rpc("set_planned_hours", {
    p_project_id: projectId,
    p_user_id: contributorId,
    p_planned_hours: parsed.value,
  });
  const changed: unknown = data;

  if (error || changed !== true) {
    // Only the error message goes to the server log, never the values.
    console.error(
      "Setting planned hours failed:",
      error?.message ?? "the change was refused",
    );
    return formError(typed, SAVE_FAILED_MESSAGE);
  }

  refresh();
  return {
    status: "saved",
    message: "Planned hours saved.",
    fieldError: null,
    value: parsed.value === null ? "" : String(parsed.value),
  };
}

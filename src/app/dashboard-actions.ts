"use server";

import { refresh } from "next/cache";
import type { PlannedHoursFormState } from "@/app/planned-hours-form-state";
import { parsePlannedHours } from "@/lib/planned-hours";
import { canSetPlannedHours, type Membership } from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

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

// The Supabase client is not typed against the schema yet, so each row is
// checked here instead of being trusted. A role the app does not know is no
// membership at all.
function toMembership(row: unknown): Membership | null {
  if (typeof row !== "object" || row === null) return null;
  const { user_id, project_id, role } = row as Record<string, unknown>;
  if (typeof user_id !== "string" || typeof project_id !== "string") {
    return null;
  }
  if (role !== "contributor" && role !== "overseer") return null;
  return { userId: user_id, projectId: project_id, role };
}

// The memberships of the signed-in user and of the contributor whose plan
// is being set, in the requested project, looked up on the server. Members
// of a project can read its memberships, so this needs no special access;
// a user who is not a member reads none.
async function loadMemberships(
  supabase: SupabaseClient,
  projectId: string,
  userIds: string[],
): Promise<Membership[]> {
  const { data, error } = await supabase
    .from("memberships")
    .select("user_id, project_id, role")
    .eq("project_id", projectId)
    .in("user_id", userIds);

  if (error) console.error("Loading memberships failed:", error.message);
  if (!Array.isArray(data)) return [];
  return data
    .map(toMembership)
    .filter((membership): membership is Membership => membership !== null);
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

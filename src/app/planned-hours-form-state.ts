// What the set-planned-hours action returns to its form. It lives outside
// dashboard-actions.ts because a "use server" file may only export async
// functions.

export type PlannedHoursFormState = {
  status: "idle" | "saved" | "error";
  // About the whole submission, for example a failed save.
  message: string | null;
  // About the planned-hours field.
  fieldError: string | null;
  // What is in the field: the saved value, or what the user typed on an
  // error, so the form is not emptied.
  value: string;
};

// The form's state before anything is submitted: the planned hours as they
// are saved, or an empty field when they are unset.
export function initialPlannedHoursFormState(
  plannedHours: number | null,
): PlannedHoursFormState {
  return {
    status: "idle",
    message: null,
    fieldError: null,
    value: plannedHours === null ? "" : String(plannedHours),
  };
}

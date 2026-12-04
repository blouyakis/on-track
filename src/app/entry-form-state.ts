import type { EntryField } from "@/lib/entry-validation";

// What the create-entry action returns to the form. It lives outside
// actions.ts because a "use server" file may only export async functions.

export type EntryFormValues = {
  date: string;
  hours: string;
  details: string;
  link: string;
  attendees: string;
  decisions: string;
  action_items: string;
};

export type EntryFormState = {
  status: "idle" | "success" | "error";
  message: string | null;
  fieldErrors: Partial<Record<EntryField, string>>;
  // What the user typed, sent back on an error so the form is not emptied.
  values: EntryFormValues | null;
};

export const initialEntryFormState: EntryFormState = {
  status: "idle",
  message: null,
  fieldErrors: {},
  values: null,
};

// What the delete action returns to the entry's delete control.
export type EntryDeleteState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

export const initialEntryDeleteState: EntryDeleteState = {
  status: "idle",
  message: null,
};

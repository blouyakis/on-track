import type { AuthFormState } from "@/app/auth-form-state";
import type { PasswordChangeField } from "@/lib/credentials";

// What the password actions return to their forms (#43). It lives outside
// account-actions.ts because a "use server" file may only export async
// functions. Passwords are never sent back.

export type PasswordFormState = {
  status: "idle" | "success" | "error";
  message: string | null;
  fieldErrors: Partial<Record<PasswordChangeField, string>>;
};

export const initialPasswordFormState: PasswordFormState = {
  status: "idle",
  message: null,
  fieldErrors: {},
};

// "Forgot password?" has the sign-in form's email field.
export type ResetRequestState = AuthFormState;

export const initialResetRequestState: ResetRequestState = {
  status: "idle",
  message: null,
  fieldErrors: {},
  email: "",
};

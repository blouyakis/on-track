"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type {
  PasswordFormState,
  ResetRequestState,
} from "@/app/account-form-state";
import { PASSWORD_RESET_CALLBACK_PATH, SIGN_IN_PATH } from "@/lib/auth-routes";
import {
  type PasswordChangeMode,
  validateCredentials,
  validatePasswordChange,
} from "@/lib/credentials";
import { isRecentRecovery } from "@/lib/password-recovery";
import { atLeast } from "@/app/min-duration";
import { createClient } from "@/utils/supabase/server";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

const CHANGED = "Your password has been changed.";
const NOT_CHANGED =
  "Your password could not be changed. Try again, or choose a different password.";

// The same answer whether or not the address has an account, so the form
// cannot be used to find out which addresses do.
// Supabase sends an email only for an existing account, which takes longer,
// so every answer waits at least this long.
const RESET_ANSWER_MS = 1500;

// Reset emails from the hosted project can land in spam, so the answer says
// where else to look.
const SENT =
  "If an account uses that address, we've sent it a link to reset the password. The link works once. If it isn't in your inbox within a few minutes, check your spam or junk folder.";

export async function requestPasswordReset(
  _previous: ResetRequestState,
  formData: FormData,
): Promise<ResetRequestState> {
  const email = text(formData, "email").trim();

  // Only the email rules apply here; the password is a placeholder.
  const emailError = validateCredentials(
    { email, password: "-" },
    "sign-in",
  ).find((error) => error.field === "email");
  if (emailError) {
    return {
      status: "error",
      message: null,
      fieldErrors: { email: emailError.message },
      email,
    };
  }

  // The link must come back to this site. Next.js checks that a server
  // action's Origin matches the host, and Supabase only sends links to the
  // redirect URLs allowed in its settings.
  const origin = (await headers()).get("origin");
  if (!origin) {
    console.error("Password reset request failed:", "no origin header");
    return {
      status: "error",
      message: "The reset link could not be sent. Try again later.",
      fieldErrors: {},
      email,
    };
  }

  const supabase = await createClient();
  // A failure is logged and answered like a success, so the answer never
  // says whether the address has an account.
  try {
    const { error } = await atLeast(
      RESET_ANSWER_MS,
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}${PASSWORD_RESET_CALLBACK_PATH}`,
      }),
    );
    if (error) console.error("Password reset request failed:", error.message);
  } catch (error) {
    console.error(
      "Password reset request failed:",
      error instanceof Error ? error.message : "unknown error",
    );
  }

  return { status: "success", message: SENT, fieldErrors: {}, email: "" };
}

function readPasswords(formData: FormData, mode: PasswordChangeMode) {
  const input = {
    current: mode === "change" ? text(formData, "current") : "",
    password: text(formData, "password"),
    confirm: text(formData, "confirm"),
  };
  const fieldErrors: PasswordFormState["fieldErrors"] = {};
  for (const { field, message } of validatePasswordChange(input, mode)) {
    fieldErrors[field] = message;
  }
  return { input, fieldErrors };
}

// After a new password, a session stolen earlier stops working. The change
// itself has succeeded, so a failure here is only logged.
async function signOutOtherSessions(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) console.error("Signing out other sessions failed:", error.message);
}

function invalid(
  fieldErrors: PasswordFormState["fieldErrors"],
): PasswordFormState {
  return { status: "error", message: null, fieldErrors };
}

function failure(message: string): PasswordFormState {
  return { status: "error", message, fieldErrors: {} };
}

// The Account page: the signed-in user changes their own password, which
// needs the current one.
export async function changePassword(
  _previous: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(SIGN_IN_PATH);

  const { input, fieldErrors } = readPasswords(formData, "change");
  if (Object.keys(fieldErrors).length > 0) return invalid(fieldErrors);

  // Whose password is checked comes from the session, never the form.
  if (!user.email) return failure(NOT_CHANGED);
  const { error: checkError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.current,
  });
  if (checkError) {
    return invalid({ current: "Your current password is not correct." });
  }

  const { error } = await supabase.auth.updateUser({
    password: input.password,
    current_password: input.current,
  });
  if (error) {
    console.error("Changing the password failed:", error.message);
    return failure(NOT_CHANGED);
  }
  await signOutOtherSessions(supabase);
  return { status: "success", message: CHANGED, fieldErrors: {} };
}

// The page a reset link leads to. The current password is not known, so
// this is allowed only right after the link was followed.
export async function resetPassword(
  _previous: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(SIGN_IN_PATH);

  if (!isRecentRecovery(data.claims.amr, Math.floor(Date.now() / 1000))) {
    return failure("This reset link has expired. Ask for a new one.");
  }

  const { input, fieldErrors } = readPasswords(formData, "reset");
  if (Object.keys(fieldErrors).length > 0) return invalid(fieldErrors);

  const { error } = await supabase.auth.updateUser({
    password: input.password,
  });
  if (error) {
    console.error("Resetting the password failed:", error.message);
    return failure(NOT_CHANGED);
  }
  await signOutOtherSessions(supabase);
  return { status: "success", message: CHANGED, fieldErrors: {} };
}

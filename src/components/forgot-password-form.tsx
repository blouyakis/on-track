"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useId } from "react";
import { requestPasswordReset } from "@/app/account-actions";
import { initialResetRequestState } from "@/app/account-form-state";
import { SIGN_IN_PATH } from "@/lib/auth-routes";
import {
  buttonPrimaryClass,
  errorClass,
  errorNoticeClass,
  fieldClass,
  hintClass,
  labelClass,
  linkClass,
} from "@/components/ui";

// Shown when the reset link's route sent the user back (#43). The URL is
// request data, so it is read inside a Suspense boundary.
function ExpiredLinkNotice() {
  const expired = useSearchParams().get("expired") === "1";
  if (!expired) return null;
  return (
    <p role="alert" className={errorNoticeClass}>
      That reset link has expired or was already used. Ask for a new one below.
    </p>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialResetRequestState,
  );
  const id = useId();
  const emailId = `${id}-email`;
  const errorId = `${id}-email-error`;
  const emailError = state.fieldErrors.email;

  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={null}>
        <ExpiredLinkNotice />
      </Suspense>
      <p className={hintClass}>
        Enter the email you signed up with, and we&apos;ll send a link to choose
        a new password.
      </p>
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={emailId} className={labelClass}>
            Email
          </label>
          <input
            id={emailId}
            type="email"
            name="email"
            required
            autoComplete="email"
            defaultValue={state.email}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? errorId : undefined}
            className={fieldClass}
          />
          {emailError && (
            <p id={errorId} className={errorClass}>
              {emailError}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className={`self-start ${buttonPrimaryClass}`}
        >
          Send reset link
        </button>
        {pending && <p className={hintClass}>Sending…</p>}
        {!pending && state.message && state.status === "error" && (
          <p role="alert" className={errorClass}>
            {state.message}
          </p>
        )}
        {!pending && state.message && state.status === "success" && (
          <p role="status" className="text-sm">
            {state.message}
          </p>
        )}
      </form>
      <p className={hintClass}>
        <Link href={SIGN_IN_PATH} className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

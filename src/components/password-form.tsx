"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { changePassword, resetPassword } from "@/app/account-actions";
import { initialPasswordFormState } from "@/app/account-form-state";
import { HOME_PATH } from "@/lib/auth-routes";
import {
  PASSWORD_MIN_LENGTH,
  type PasswordChangeField,
  type PasswordChangeMode,
} from "@/lib/credentials";
import {
  buttonPrimaryClass,
  errorClass,
  fieldClass,
  hintClass,
  labelClass,
  linkClass,
} from "@/components/ui";

const COPY = {
  change: { action: changePassword, submit: "Change password" },
  reset: { action: resetPassword, submit: "Save new password" },
} as const;

// The Account page's password change and the reset page's new password
// (#43). The browser's checks are for convenience; the actions validate every
// submission again.
export function PasswordForm({ mode }: { mode: PasswordChangeMode }) {
  const copy = COPY[mode];
  const [state, formAction, pending] = useActionState(
    copy.action,
    initialPasswordFormState,
  );
  const id = useId();

  // After a reset the link is used up, so the form gives way to a way on.
  if (mode === "reset" && state.status === "success") {
    return (
      <div className="flex flex-col gap-2">
        <p role="status" className="text-sm">
          {state.message}
        </p>
        <p>
          <Link href={HOME_PATH} className={linkClass}>
            Go to your projects
          </Link>
        </p>
      </div>
    );
  }

  function field(
    name: PasswordChangeField,
    label: string,
    autoComplete: string,
    hint?: string,
  ) {
    const error = state.fieldErrors[name];
    const inputId = `${id}-${name}`;
    const describedBy =
      [hint && `${inputId}-hint`, error && `${inputId}-error`]
        .filter(Boolean)
        .join(" ") || undefined;
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={inputId} className={labelClass}>
          {label}
        </label>
        <input
          id={inputId}
          type="password"
          name={name}
          required
          autoComplete={autoComplete}
          minLength={name === "current" ? undefined : PASSWORD_MIN_LENGTH}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={fieldClass}
        />
        {hint && (
          <p id={`${inputId}-hint`} className={hintClass}>
            {hint}
          </p>
        )}
        {error && (
          <p id={`${inputId}-error`} className={errorClass}>
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {mode === "change" &&
        field("current", "Current password", "current-password")}
      {field(
        "password",
        "New password",
        "new-password",
        `At least ${PASSWORD_MIN_LENGTH} characters.`,
      )}
      {field("confirm", "Confirm new password", "new-password")}

      <button
        type="submit"
        disabled={pending}
        className={`self-start ${buttonPrimaryClass}`}
      >
        {copy.submit}
      </button>

      {pending && <p className={hintClass}>Saving…</p>}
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
  );
}

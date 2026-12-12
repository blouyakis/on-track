"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { openResetLink } from "@/app/reset-link-actions";
import {
  buttonPrimaryClass,
  errorNoticeClass,
  hintClass,
  linkClass,
} from "@/components/ui";
import { FORGOT_PASSWORD_PATH } from "@/lib/auth-routes";

function ContinueButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`self-start ${buttonPrimaryClass}`}
    >
      Continue to reset your password
    </button>
  );
}

// The body of /auth/reset (#43). Opening the link only shows this form; the
// token is verified when Continue is pressed (openResetLink). The URL is
// request data, so the page reads it inside a Suspense boundary.
export function OpenResetLinkForm() {
  const params = useSearchParams();
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const code = params.get("code");

  if (!tokenHash && !code) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className={errorNoticeClass}>
          That reset link is incomplete. Ask for a new one.
        </p>
        <p>
          <Link href={FORGOT_PASSWORD_PATH} className={linkClass}>
            Ask for a new reset link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={openResetLink} className="flex flex-col gap-4">
      <p className={hintClass}>
        Continue to choose a new password. The link works once.
      </p>
      {tokenHash ? (
        <>
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type ?? ""} />
        </>
      ) : (
        <input type="hidden" name="code" value={code ?? ""} />
      )}
      <ContinueButton />
    </form>
  );
}

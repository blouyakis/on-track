import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PasswordForm } from "@/components/password-form";
import {
  cardClass,
  cardTitleClass,
  errorNoticeClass,
  linkClass,
} from "@/components/ui";
import { FORGOT_PASSWORD_PATH, SIGN_IN_PATH } from "@/lib/auth-routes";
import { isRecentRecovery } from "@/lib/password-recovery";
import { createClient } from "@/utils/supabase/server";

// Read at request time, after connection().
const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

// The page a reset link leads to (#43). The form shows only within 15
// minutes of following the link; resetPassword checks the same again.
export async function ResetPasswordContent() {
  // Request time only: the Supabase client reads the clock to check whether
  // the session has expired, which must not run during a prerender.
  await connection();

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(SIGN_IN_PATH);

  const recent = isRecentRecovery(data.claims.amr, nowInSeconds());

  return (
    <section className={cardClass}>
      <h2 className={cardTitleClass}>Choose a new password</h2>
      {recent ? (
        <PasswordForm mode="reset" />
      ) : (
        <div className="flex flex-col gap-3">
          <p className={errorNoticeClass}>
            This page works for 15 minutes after you open a reset link.
          </p>
          <p>
            <Link href={FORGOT_PASSWORD_PATH} className={linkClass}>
              Ask for a new reset link
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}

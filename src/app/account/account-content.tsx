import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PasswordForm } from "@/components/password-form";
import { SignedInBar } from "@/components/signed-in-bar";
import { cardClass, cardTitleClass, mutedClass } from "@/components/ui";
import { SIGN_IN_PATH } from "@/lib/auth-routes";
import { createClient } from "@/utils/supabase/server";

// The Account page (#43): who is signed in, and changing the password.
export async function AccountContent() {
  // Request time only: the Supabase client reads the clock to check whether
  // the session has expired, which must not run during a prerender.
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(SIGN_IN_PATH);

  return (
    <div className="flex flex-col gap-6">
      <SignedInBar email={user.email} />
      <h2 className="text-2xl font-semibold tracking-tight">Account</h2>

      <section aria-labelledby="account-email" className={cardClass}>
        <h3 id="account-email" className={cardTitleClass}>
          Email
        </h3>
        <p className={mutedClass}>{user.email}</p>
      </section>

      <section aria-labelledby="change-password" className={cardClass}>
        <h3 id="change-password" className={cardTitleClass}>
          Change password
        </h3>
        <PasswordForm mode="change" />
      </section>
    </div>
  );
}

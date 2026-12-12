"use server";

import { redirect } from "next/navigation";
import { FORGOT_PASSWORD_PATH, RESET_PASSWORD_PATH } from "@/lib/auth-routes";
import { createClient } from "@/utils/supabase/server";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

// The "Continue" button on /auth/reset, the page a password reset email
// links to (#43). Verifying here, on a POST, and not when the link is
// opened, means a link scanner or a page on another site cannot use up the
// token or sign anyone in: Next.js refuses a server action whose Origin is
// not this site. A token_hash link needs no cookie from the browser that
// asked for it, so it works in any browser. Only recovery tokens are
// verified. A `code` link, from an email sent before the template change, is
// still traded for a session (that works only in the browser that asked).
// The destination is fixed, so the link cannot send anyone to another site.
export async function openResetLink(formData: FormData): Promise<never> {
  const tokenHash = text(formData, "token_hash");
  const code = text(formData, "code");

  let error: { message: string } | null = null;
  let tried = false;

  if (tokenHash) {
    if (text(formData, "type") === "recovery") {
      const supabase = await createClient();
      ({ error } = await supabase.auth.verifyOtp({
        type: "recovery",
        token_hash: tokenHash,
      }));
      tried = true;
    }
  } else if (code) {
    const supabase = await createClient();
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
    tried = true;
  }

  if (tried && !error) redirect(RESET_PASSWORD_PATH);
  if (error) {
    console.error("Opening a password reset link failed:", error.message);
  }
  redirect(`${FORGOT_PASSWORD_PATH}?expired=1`);
}

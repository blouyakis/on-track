import { NextResponse } from "next/server";
import { FORGOT_PASSWORD_PATH, RESET_PASSWORD_PATH } from "@/lib/auth-routes";
import { createClient } from "@/utils/supabase/server";

// The link in a password reset email (#43). The email template links here
// with a one-time token_hash; verifying it signs the user in for the reset
// page. It needs no cookie from the browser that asked for the link, so the
// email can be opened anywhere, such as on a phone. Only recovery tokens are
// verified here. A `code` link, from an email sent before the template
// change, is still traded for a session (that works only in the browser that
// asked). The destination is fixed, so the link cannot send anyone to
// another site.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const code = url.searchParams.get("code");

  let error: { message: string } | null = null;
  let tried = false;

  if (tokenHash) {
    if (url.searchParams.get("type") === "recovery") {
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

  if (tried && !error) {
    return NextResponse.redirect(new URL(RESET_PASSWORD_PATH, url), 303);
  }
  if (error) {
    console.error("Opening a password reset link failed:", error.message);
  }

  return NextResponse.redirect(
    new URL(`${FORGOT_PASSWORD_PATH}?expired=1`, url),
    303,
  );
}

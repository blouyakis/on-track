import { NextResponse } from "next/server";
import { FORGOT_PASSWORD_PATH, RESET_PASSWORD_PATH } from "@/lib/auth-routes";
import { createClient } from "@/utils/supabase/server";

// The link in a password reset email (#43). Supabase adds a one-time code;
// trading it for a session signs the user in for the reset page. The
// destination is fixed, so the link cannot send anyone to another site.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(RESET_PASSWORD_PATH, url), 303);
    }
    console.error("Opening a password reset link failed:", error.message);
  }

  return NextResponse.redirect(
    new URL(`${FORGOT_PASSWORD_PATH}?expired=1`, url),
    303,
  );
}

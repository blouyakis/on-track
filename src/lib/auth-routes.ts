// Which pages need a session. Every page does, except the ones a signed-out
// visitor uses to get one, and the link in a password reset email. The proxy applies this rule to each request; the
// pages and server actions still check the session themselves.

export const SIGN_IN_PATH = "/sign-in";
export const SIGN_UP_PATH = "/sign-up";
export const HOME_PATH = "/";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
export const RESET_PASSWORD_PATH = "/reset-password";
export const PASSWORD_RESET_CALLBACK_PATH = "/auth/reset";
export const ACCOUNT_PATH = "/account";

// For signed-out visitors only: a signed-in user is sent home.
const PUBLIC_PATHS: readonly string[] = [
  SIGN_IN_PATH,
  SIGN_UP_PATH,
  FORGOT_PASSWORD_PATH,
];

// For everyone. The reset link arrives without a session, and may be opened
// in a browser that is already signed in.
const OPEN_PATHS: readonly string[] = [PASSWORD_RESET_CALLBACK_PATH];

function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;
}

// Returns the path to redirect to, or null when the visitor may stay.
export function authRedirectFor(
  pathname: string,
  isSignedIn: boolean,
): string | null {
  // Exact matches only, so a new page is protected unless it is listed.
  const path = withoutTrailingSlash(pathname);
  if (OPEN_PATHS.includes(path)) return null;
  const isPublic = PUBLIC_PATHS.includes(path);

  if (!isSignedIn) return isPublic ? null : SIGN_IN_PATH;
  return isPublic ? HOME_PATH : null;
}

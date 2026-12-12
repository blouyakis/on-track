import { describe, expect, test } from "vitest";
import {
  ACCOUNT_PATH,
  FORGOT_PASSWORD_PATH,
  HOME_PATH,
  PASSWORD_RESET_CALLBACK_PATH,
  RESET_PASSWORD_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
  authRedirectFor,
} from "@/lib/auth-routes";

describe("authRedirectFor", () => {
  test("uses /sign-in, /sign-up and / as the paths", () => {
    expect(SIGN_IN_PATH).toBe("/sign-in");
    expect(SIGN_UP_PATH).toBe("/sign-up");
    expect(HOME_PATH).toBe("/");
  });

  test.each(["/", "/projects", "/projects/abc/entries", "/anything-else"])(
    "sends a signed-out visitor on %s to the sign-in page",
    (pathname) => {
      expect(authRedirectFor(pathname, false)).toBe(SIGN_IN_PATH);
    },
  );

  test.each([SIGN_IN_PATH, SIGN_UP_PATH])(
    "lets a signed-out visitor stay on %s",
    (pathname) => {
      expect(authRedirectFor(pathname, false)).toBeNull();
    },
  );

  test.each([SIGN_IN_PATH, SIGN_UP_PATH])(
    "sends a signed-in user on %s to the home page",
    (pathname) => {
      expect(authRedirectFor(pathname, true)).toBe(HOME_PATH);
    },
  );

  test.each(["/", "/projects", "/projects/abc/entries"])(
    "lets a signed-in user stay on %s",
    (pathname) => {
      expect(authRedirectFor(pathname, true)).toBeNull();
    },
  );

  test("treats a trailing slash as the same page", () => {
    expect(authRedirectFor("/sign-in/", false)).toBeNull();
    expect(authRedirectFor("/sign-up/", true)).toBe(HOME_PATH);
  });

  // Only an exact match is public. A path that merely starts with a public
  // one is protected like everything else.
  test.each(["/sign-in/extra", "/sign-in-other", "/sign-upgrade", "/SIGN-IN"])(
    "does not treat %s as a public page",
    (pathname) => {
      expect(authRedirectFor(pathname, false)).toBe(SIGN_IN_PATH);
    },
  );
});

// #43: the account page and password reset.
describe("authRedirectFor, account and password reset", () => {
  test("uses /forgot-password, /reset-password, /auth/reset and /account", () => {
    expect(FORGOT_PASSWORD_PATH).toBe("/forgot-password");
    expect(RESET_PASSWORD_PATH).toBe("/reset-password");
    expect(PASSWORD_RESET_CALLBACK_PATH).toBe("/auth/reset");
    expect(ACCOUNT_PATH).toBe("/account");
  });

  test("lets a signed-out visitor ask for a reset link", () => {
    expect(authRedirectFor(FORGOT_PASSWORD_PATH, false)).toBeNull();
  });

  test("sends a signed-in user asking for a reset link to the home page", () => {
    expect(authRedirectFor(FORGOT_PASSWORD_PATH, true)).toBe(HOME_PATH);
  });

  // The link in the email arrives without a session, and may be opened in a
  // browser that is already signed in.
  test.each([false, true])(
    "lets the reset link through whether signed in or not (%s)",
    (isSignedIn) => {
      expect(
        authRedirectFor(PASSWORD_RESET_CALLBACK_PATH, isSignedIn),
      ).toBeNull();
    },
  );

  test.each([RESET_PASSWORD_PATH, ACCOUNT_PATH])(
    "keeps %s for signed-in users only",
    (pathname) => {
      expect(authRedirectFor(pathname, false)).toBe(SIGN_IN_PATH);
      expect(authRedirectFor(pathname, true)).toBeNull();
    },
  );

  test("does not open paths under the reset link", () => {
    expect(authRedirectFor("/auth/reset/extra", false)).toBe(SIGN_IN_PATH);
    expect(authRedirectFor("/auth", false)).toBe(SIGN_IN_PATH);
  });
});

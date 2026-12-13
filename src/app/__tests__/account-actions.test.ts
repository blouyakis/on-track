import { redirect } from "next/navigation";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  changePassword,
  requestPasswordReset,
  resetPassword,
} from "@/app/account-actions";
import {
  initialPasswordFormState,
  initialResetRequestState,
} from "@/app/account-form-state";
import { atLeast } from "@/app/min-duration";
import { createClient } from "@/utils/supabase/server";

// #43: the Account page's password change, "Forgot password?" and the page a
// reset link leads to. Supabase is mocked at the boundary.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));

// The real helper waits; the fake records the wait and returns at once.
vi.mock("@/app/min-duration", () => ({
  atLeast: vi.fn(<T>(_ms: number, work: Promise<T>) => work),
}));

const REDIRECT = "NEXT_REDIRECT";
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

const ORIGIN = "https://ontrack.example";
const requestHeaders = vi.hoisted(() => ({
  current: new Map<string, string>([["origin", "https://ontrack.example"]]),
}));
vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (name: string) => requestHeaders.current.get(name) ?? null,
  }),
}));

type AuthError = { message: string } | null;
const NOW = 1_800_000_000;
const EMAIL = "bobbi@example.com";
const CURRENT = "the-current-password";
const NEW = "a-brand-new-password";

type FakeOptions = {
  user?: { id: string; email?: string } | null;
  amr?: unknown;
  resetError?: AuthError;
  signInError?: AuthError;
  updateError?: AuthError;
};

function fakeSupabase({
  user = { id: "user-1", email: EMAIL },
  amr = [{ method: "recovery", timestamp: NOW - 60 }],
  resetError = null,
  signInError = null,
  updateError = null,
  signOutError = null,
}: FakeOptions & { signOutError?: AuthError } = {}) {
  const auth = {
    getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    getClaims: vi.fn().mockResolvedValue({
      data: user ? { claims: { sub: user.id, amr } } : null,
      error: null,
    }),
    resetPasswordForEmail: vi
      .fn()
      .mockResolvedValue({ data: {}, error: resetError }),
    signInWithPassword: vi.fn().mockResolvedValue({
      data: signInError ? { user: null, session: null } : { user, session: {} },
      error: signInError,
    }),
    signOut: vi.fn().mockResolvedValue({ error: signOutError }),
    updateUser: vi
      .fn()
      .mockResolvedValue({ data: { user }, error: updateError }),
  };
  vi.mocked(createClient).mockResolvedValue({ auth } as unknown as Awaited<
    ReturnType<typeof createClient>
  >);
  return auth;
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW * 1000);
  requestHeaders.current = new Map([["origin", ORIGIN]]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const SENT =
  "If an account uses that address, we've sent it a link to reset the password. The link works once. If it isn't in your inbox within a few minutes, check your spam or junk folder.";

describe("requestPasswordReset", () => {
  test("sends the link to /auth/reset on this site", async () => {
    const auth = fakeSupabase({ user: null });

    const state = await requestPasswordReset(
      initialResetRequestState,
      form({ email: ` ${EMAIL} ` }),
    );

    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(EMAIL, {
      redirectTo: `${ORIGIN}/auth/reset`,
    });
    expect(state).toEqual({
      status: "success",
      message: SENT,
      fieldErrors: {},
      email: "",
    });
  });

  // Saying the address has no account would tell anyone which ones do.
  test("gives the same answer when Supabase refuses, and logs only the error message", async () => {
    fakeSupabase({ user: null, resetError: { message: "User not found" } });

    const state = await requestPasswordReset(
      initialResetRequestState,
      form({ email: EMAIL }),
    );

    expect(state.message).toBe(SENT);
    expect(state.status).toBe("success");
    expect(console.error).toHaveBeenCalledWith(
      "Password reset request failed:",
      "User not found",
    );
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
      EMAIL,
    );
  });

  test.each([
    ["", "Email is required."],
    ["not-an-email", "Enter a valid email address."],
  ])("validates the address on the server (%s)", async (email, message) => {
    const auth = fakeSupabase({ user: null });

    const state = await requestPasswordReset(
      initialResetRequestState,
      form({ email }),
    );

    expect(state.status).toBe("error");
    expect(state.fieldErrors).toEqual({ email: message });
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  test("sends nothing when the request has no origin", async () => {
    const auth = fakeSupabase({ user: null });
    requestHeaders.current = new Map();

    const state = await requestPasswordReset(
      initialResetRequestState,
      form({ email: EMAIL }),
    );

    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(state.status).toBe("error");
    expect(state.message).toBe(
      "The reset link could not be sent. Try again later.",
    );
  });
});

describe("requestPasswordReset, timing", () => {
  // Supabase answers faster for an address without an account, so every
  // answer takes at least the same time.
  test("waits a fixed minimum before answering", async () => {
    fakeSupabase({ user: null });

    await requestPasswordReset(
      initialResetRequestState,
      form({ email: EMAIL }),
    );

    expect(atLeast).toHaveBeenCalledTimes(1);
    expect(vi.mocked(atLeast).mock.calls[0][0]).toBe(1500);
  });
});

describe("requestPasswordReset, when Supabase cannot be reached", () => {
  // The same answer as always, not an error page (PR #144 review).
  test("gives the usual answer and logs only the error message", async () => {
    const auth = fakeSupabase({ user: null });
    auth.resetPasswordForEmail.mockRejectedValue(new Error("fetch failed"));

    const state = await requestPasswordReset(
      initialResetRequestState,
      form({ email: EMAIL }),
    );

    expect(state).toEqual({
      status: "success",
      message: SENT,
      fieldErrors: {},
      email: "",
    });
    expect(console.error).toHaveBeenCalledWith(
      "Password reset request failed:",
      "fetch failed",
    );
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
      EMAIL,
    );
  });
});

// After a change or reset, a stolen session elsewhere stops working.
describe("signing out other sessions", () => {
  test("after a password change", async () => {
    const auth = fakeSupabase();

    await changePassword(
      initialPasswordFormState,
      form({ current: CURRENT, password: NEW, confirm: NEW }),
    );

    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  test("after a reset", async () => {
    const auth = fakeSupabase();

    await resetPassword(
      initialPasswordFormState,
      form({ password: NEW, confirm: NEW }),
    );

    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  test("not when the change failed", async () => {
    const auth = fakeSupabase({ updateError: { message: "weak" } });

    await changePassword(
      initialPasswordFormState,
      form({ current: CURRENT, password: NEW, confirm: NEW }),
    );

    expect(auth.signOut).not.toHaveBeenCalled();
  });

  test("still reports success if signing the others out fails, and logs it", async () => {
    fakeSupabase({ signOutError: { message: "network" } });

    const state = await resetPassword(
      initialPasswordFormState,
      form({ password: NEW, confirm: NEW }),
    );

    expect(state.status).toBe("success");
    expect(console.error).toHaveBeenCalledWith(
      "Signing out other sessions failed:",
      "network",
    );
  });
});

describe("changePassword", () => {
  const fields = { current: CURRENT, password: NEW, confirm: NEW };

  test("checks the current password for the signed-in user, then changes it", async () => {
    const auth = fakeSupabase();

    const state = await changePassword(
      initialPasswordFormState,
      form({ ...fields, email: "someone-else@example.com" }),
    );

    // The email comes from the session, never from the form.
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: EMAIL,
      password: CURRENT,
    });
    expect(auth.updateUser).toHaveBeenCalledWith({
      password: NEW,
      current_password: CURRENT,
    });
    expect(state).toEqual({
      status: "success",
      message: "Your password has been changed.",
      fieldErrors: {},
    });
  });

  test("refuses a wrong current password and changes nothing", async () => {
    const auth = fakeSupabase({
      signInError: { message: "Invalid login credentials" },
    });

    const state = await changePassword(initialPasswordFormState, form(fields));

    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(state.status).toBe("error");
    expect(state.fieldErrors).toEqual({
      current: "Your current password is not correct.",
    });
  });

  test("validates on the server before calling Supabase", async () => {
    const auth = fakeSupabase();

    const state = await changePassword(
      initialPasswordFormState,
      form({ current: "", password: "short", confirm: "other" }),
    );

    expect(Object.keys(state.fieldErrors)).toEqual([
      "current",
      "password",
      "confirm",
    ]);
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  test("shows a general message when the change fails, and logs only the error message", async () => {
    fakeSupabase({ updateError: { message: "Password is known to be weak" } });

    const state = await changePassword(initialPasswordFormState, form(fields));

    expect(state.status).toBe("error");
    expect(state.message).toBe(
      "Your password could not be changed. Try again, or choose a different password.",
    );
    expect(console.error).toHaveBeenCalledWith(
      "Changing the password failed:",
      "Password is known to be weak",
    );
  });

  test("sends a signed-out visitor to the sign-in page", async () => {
    const auth = fakeSupabase({ user: null });

    await expect(
      changePassword(initialPasswordFormState, form(fields)),
    ).rejects.toThrow(REDIRECT);

    expect(redirect).toHaveBeenCalledWith("/sign-in");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});

describe("resetPassword", () => {
  const fields = { password: NEW, confirm: NEW };

  test("sets the new password right after a reset link", async () => {
    const auth = fakeSupabase();

    const state = await resetPassword(initialPasswordFormState, form(fields));

    expect(auth.updateUser).toHaveBeenCalledWith({ password: NEW });
    expect(state).toEqual({
      status: "success",
      message: "Your password has been changed.",
      fieldErrors: {},
    });
  });

  // Without this, anyone at a signed-in computer could set a new password
  // without knowing the current one.
  test.each([
    ["a password sign-in", [{ method: "password", timestamp: NOW - 60 }]],
    ["an old reset link", [{ method: "recovery", timestamp: NOW - 16 * 60 }]],
  ])("refuses a session from %s", async (_label, amr) => {
    const auth = fakeSupabase({ amr });

    const state = await resetPassword(initialPasswordFormState, form(fields));

    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(state.status).toBe("error");
    expect(state.message).toBe(
      "This reset link has expired. Ask for a new one.",
    );
  });

  test("validates on the server", async () => {
    const auth = fakeSupabase();

    const state = await resetPassword(
      initialPasswordFormState,
      form({ password: NEW, confirm: "different" }),
    );

    expect(state.fieldErrors).toEqual({
      confirm: "The passwords do not match.",
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  test("shows a general message when the change fails", async () => {
    fakeSupabase({ updateError: { message: "Session expired" } });

    const state = await resetPassword(initialPasswordFormState, form(fields));

    expect(state.status).toBe("error");
    expect(state.message).toBe(
      "Your password could not be changed. Try again, or choose a different password.",
    );
  });

  test("sends a visitor without a session to the sign-in page", async () => {
    const auth = fakeSupabase({ user: null });

    await expect(
      resetPassword(initialPasswordFormState, form(fields)),
    ).rejects.toThrow(REDIRECT);

    expect(redirect).toHaveBeenCalledWith("/sign-in");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});

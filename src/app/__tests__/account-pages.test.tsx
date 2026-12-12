import { cleanup, render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AccountContent } from "@/app/account/account-content";
import ForgotPasswordPage from "@/app/forgot-password/page";
import { ResetPasswordContent } from "@/app/reset-password/reset-password-content";
import SignInPage from "@/app/sign-in/page";
import { createClient } from "@/utils/supabase/server";

// #43: the Account page, "Forgot password?" and the reset page. The actions
// have their own tests; these check what each page shows.
vi.mock("@/app/auth-actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/app/account-actions", () => ({
  changePassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
  usePathname: () => "/",
  useSearchParams: () => searchParams.current,
}));

const NOW = 1_800_000_000;

function fakeSupabase({
  user = { id: "user-1", email: "bobbi@example.com" } as {
    id: string;
    email: string;
  } | null,
  amr = [{ method: "recovery", timestamp: NOW - 60 }] as unknown,
} = {}) {
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      getClaims: vi.fn().mockResolvedValue({
        data: user
          ? { claims: { sub: user.id, email: user.email, amr } }
          : null,
        error: null,
      }),
    },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW * 1000);
  searchParams.current = new URLSearchParams();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("sign-in page", () => {
  test("offers a Forgot password? link", () => {
    render(<SignInPage />);

    expect(
      screen
        .getByRole("link", { name: "Forgot password?" })
        .getAttribute("href"),
    ).toBe("/forgot-password");
  });
});

describe("forgot password page", () => {
  test("asks for the email and links back to sign in", () => {
    render(<ForgotPasswordPage />);

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Reset your password",
    );
    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Send reset link" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Back to sign in" })
        .getAttribute("href"),
    ).toBe("/sign-in");
  });

  test("says when a reset link has expired", () => {
    searchParams.current = new URLSearchParams("expired=1");
    render(<ForgotPasswordPage />);

    expect(screen.getByRole("alert").textContent).toBe(
      "That reset link has expired or was already used. Ask for a new one below.",
    );
  });

  test("says nothing about a link otherwise", () => {
    render(<ForgotPasswordPage />);

    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("reset password page", () => {
  test("asks for the new password twice, not the current one", async () => {
    fakeSupabase();

    render(await ResetPasswordContent());

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Choose a new password",
    );
    expect(screen.getByLabelText("New password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm new password")).toBeTruthy();
    expect(screen.queryByLabelText("Current password")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Save new password" }),
    ).toBeTruthy();
  });

  // A reset link opened for someone else's account would be obvious.
  test("says whose password is being reset", async () => {
    fakeSupabase();

    render(await ResetPasswordContent());

    expect(screen.getByText(/^Choosing a new password for/).textContent).toBe(
      "Choosing a new password for bobbi@example.com.",
    );
  });

  test("shows no form when the session is not from a recent reset link", async () => {
    fakeSupabase({ amr: [{ method: "password", timestamp: NOW - 60 }] });

    render(await ResetPasswordContent());

    expect(screen.queryByLabelText("New password")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Ask for a new reset link" })
        .getAttribute("href"),
    ).toBe("/forgot-password");
  });

  test("sends a visitor without a session to sign in", async () => {
    fakeSupabase({ user: null });

    await expect(ResetPasswordContent()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });
});

describe("account page", () => {
  test("shows the signed-in email and a change password form", async () => {
    fakeSupabase();

    render(await AccountContent());

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Account",
    );
    expect(screen.getAllByText("bobbi@example.com").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "Change password" }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Current password")).toBeTruthy();
    expect(screen.getByLabelText("New password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm new password")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Change password" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });

  test("sends a signed-out visitor to sign in", async () => {
    fakeSupabase({ user: null });

    await expect(AccountContent()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/sign-in");
  });
});

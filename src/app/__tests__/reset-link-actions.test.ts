import { redirect } from "next/navigation";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { openResetLink } from "@/app/reset-link-actions";
import { createClient } from "@/utils/supabase/server";

// #43: the "Continue" button on /auth/reset, the page a password reset email
// links to. Only this POST verifies the link's token, so opening the link
// (a scanner, or a page on another site) signs nobody in. A token_hash link
// needs no cookie from the browser that asked for it, so it works in any
// browser. A `code` link, from an email sent before the template change, is
// still traded for a session.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));

function fakeSupabase(error: { message: string } | null = null) {
  const auth = {
    exchangeCodeForSession: vi.fn().mockResolvedValue({ data: {}, error }),
    verifyOtp: vi.fn().mockResolvedValue({ data: {}, error }),
  };
  vi.mocked(createClient).mockResolvedValue({ auth } as unknown as Awaited<
    ReturnType<typeof createClient>
  >);
  return auth;
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

async function open(fields: Record<string, string>) {
  await expect(openResetLink(form(fields))).rejects.toThrow("NEXT_REDIRECT");
  return vi.mocked(redirect).mock.calls[0][0];
}

const RESET = "/reset-password";
const EXPIRED = "/forgot-password?expired=1";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("openResetLink, with a token_hash link", () => {
  test("verifies the token and goes to the reset page", async () => {
    const auth = fakeSupabase();

    const destination = await open({ token_hash: "abc123", type: "recovery" });

    expect(auth.verifyOtp).toHaveBeenCalledWith({
      type: "recovery",
      token_hash: "abc123",
    });
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(destination).toBe(RESET);
  });

  test("sends a used or expired token back to ask for a new one", async () => {
    fakeSupabase({ message: "Email link is invalid or has expired" });

    const destination = await open({ token_hash: "used", type: "recovery" });

    expect(destination).toBe(EXPIRED);
    expect(console.error).toHaveBeenCalledWith(
      "Opening a password reset link failed:",
      "Email link is invalid or has expired",
    );
  });

  // Only resets: a sign-up, email-change or magic-link token is not
  // verified here.
  test.each(["", "signup", "email", "magiclink"])(
    "treats a token without type recovery as expired (%j)",
    async (type) => {
      const auth = fakeSupabase();

      const destination = await open({ token_hash: "abc123", type });

      expect(auth.verifyOtp).not.toHaveBeenCalled();
      expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
      expect(destination).toBe(EXPIRED);
    },
  );

  // No destination is read from the form, so the link cannot send anyone
  // elsewhere.
  test("ignores any other destination in the form", async () => {
    fakeSupabase();

    const destination = await open({
      token_hash: "abc",
      type: "recovery",
      next: "https://evil.example",
    });

    expect(destination).toBe(RESET);
  });
});

describe("openResetLink, with a code link", () => {
  test("trades the code for a session and goes to the reset page", async () => {
    const auth = fakeSupabase();

    const destination = await open({ code: "abc123" });

    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(destination).toBe(RESET);
  });

  test("sends a used or expired code back to ask for a new one", async () => {
    fakeSupabase({ message: "invalid flow state" });

    const destination = await open({ code: "used" });

    expect(destination).toBe(EXPIRED);
    expect(console.error).toHaveBeenCalledWith(
      "Opening a password reset link failed:",
      "invalid flow state",
    );
  });
});

describe("openResetLink, without a token", () => {
  test("treats the link as expired", async () => {
    const auth = fakeSupabase();

    const destination = await open({});

    expect(auth.verifyOtp).not.toHaveBeenCalled();
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(destination).toBe(EXPIRED);
  });
});

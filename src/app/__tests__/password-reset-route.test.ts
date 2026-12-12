import { beforeEach, describe, expect, test, vi } from "vitest";
import { GET } from "@/app/auth/reset/route";
import { createClient } from "@/utils/supabase/server";

// #43: the link in a password reset email. It verifies the link's token
// (or, for emails sent before the template change, trades the one-time code)
// for a session, then sends the user to choose a new password.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));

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

function get(search: string) {
  return GET(new Request(`https://ontrack.example/auth/reset${search}`));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /auth/reset", () => {
  test("trades the code for a session and goes to the reset page", async () => {
    const auth = fakeSupabase();

    const response = await get("?code=abc123");

    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "https://ontrack.example/reset-password",
    );
  });

  test("sends a used or expired link back to ask for a new one", async () => {
    fakeSupabase({ message: "invalid flow state" });

    const response = await get("?code=used");

    expect(response.headers.get("location")).toBe(
      "https://ontrack.example/forgot-password?expired=1",
    );
    expect(console.error).toHaveBeenCalledWith(
      "Opening a password reset link failed:",
      "invalid flow state",
    );
  });

  test("treats a link without a code as expired", async () => {
    const auth = fakeSupabase();

    const response = await get("");

    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://ontrack.example/forgot-password?expired=1",
    );
  });

  // No "next" parameter is read, so the link cannot send anyone elsewhere.
  test("ignores any other destination in the link", async () => {
    fakeSupabase();

    const response = await get("?code=abc&next=https://evil.example");

    expect(response.headers.get("location")).toBe(
      "https://ontrack.example/reset-password",
    );
  });
  // A token_hash link needs no cookie from the browser that asked for it, so
  // it works in any browser (Ziye's review of #144).
  describe("with a token_hash link", () => {
    test("verifies the token and goes to the reset page", async () => {
      const auth = fakeSupabase();

      const response = await get("?token_hash=abc123&type=recovery");

      expect(auth.verifyOtp).toHaveBeenCalledWith({
        type: "recovery",
        token_hash: "abc123",
      });
      expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe(
        "https://ontrack.example/reset-password",
      );
    });

    test("sends a used or expired token back to ask for a new one", async () => {
      fakeSupabase({ message: "Email link is invalid or has expired" });

      const response = await get("?token_hash=used&type=recovery");

      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe(
        "https://ontrack.example/forgot-password?expired=1",
      );
      expect(console.error).toHaveBeenCalledWith(
        "Opening a password reset link failed:",
        "Email link is invalid or has expired",
      );
    });

    // This route only does resets: a sign-up, email-change or magic-link
    // token is not verified here.
    test.each(["", "&type=signup", "&type=email", "&type=magiclink"])(
      "treats a token without type=recovery as expired (%s)",
      async (type) => {
        const auth = fakeSupabase();

        const response = await get(`?token_hash=abc123${type}`);

        expect(auth.verifyOtp).not.toHaveBeenCalled();
        expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
        expect(response.headers.get("location")).toBe(
          "https://ontrack.example/forgot-password?expired=1",
        );
      },
    );

    test("ignores any other destination in the link", async () => {
      fakeSupabase();

      const response = await get(
        "?token_hash=abc&type=recovery&next=https://evil.example",
      );

      expect(response.headers.get("location")).toBe(
        "https://ontrack.example/reset-password",
      );
    });
  });
});

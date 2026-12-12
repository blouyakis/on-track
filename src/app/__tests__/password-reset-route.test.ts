import { beforeEach, describe, expect, test, vi } from "vitest";
import { GET } from "@/app/auth/reset/route";
import { createClient } from "@/utils/supabase/server";

// #43: the link in a password reset email. It trades the one-time code for
// a session, then sends the user to choose a new password.
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));

function fakeSupabase(error: { message: string } | null = null) {
  const auth = {
    exchangeCodeForSession: vi.fn().mockResolvedValue({ data: {}, error }),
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
});

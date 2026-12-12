import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ResetLinkPage from "@/app/auth/reset/page";
import { createClient } from "@/utils/supabase/server";

// #43: /auth/reset, the page a password reset email links to. Opening it
// verifies nothing; it shows a Continue button that posts the link's token
// to openResetLink, which has its own tests.
vi.mock("@/app/reset-link-actions", () => ({ openResetLink: vi.fn() }));
vi.mock("@/utils/supabase/server", () => ({ createClient: vi.fn() }));

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/auth/reset",
  useSearchParams: () => searchParams.current,
}));

function hidden(name: string): string | null {
  const input = document.querySelector<HTMLInputElement>(
    `input[type="hidden"][name="${name}"]`,
  );
  return input ? input.value : null;
}

beforeEach(() => {
  vi.clearAllMocks();
  searchParams.current = new URLSearchParams();
});
afterEach(cleanup);

describe("reset link page", () => {
  test("asks to continue, with the link's token in the form", () => {
    searchParams.current = new URLSearchParams(
      "token_hash=abc123&type=recovery",
    );

    render(<ResetLinkPage />);

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Reset your password",
    );
    expect(
      screen.getByRole("button", { name: "Continue to reset your password" }),
    ).toBeTruthy();
    expect(hidden("token_hash")).toBe("abc123");
    expect(hidden("type")).toBe("recovery");
    expect(hidden("code")).toBeNull();
  });

  test("carries a code link's code", () => {
    searchParams.current = new URLSearchParams("code=xyz");

    render(<ResetLinkPage />);

    expect(hidden("code")).toBe("xyz");
    expect(hidden("token_hash")).toBeNull();
  });

  // A link scanner or another site that opens the link signs nobody in.
  test("opening the link does not contact Supabase", () => {
    searchParams.current = new URLSearchParams(
      "token_hash=abc123&type=recovery",
    );

    render(<ResetLinkPage />);

    expect(createClient).not.toHaveBeenCalled();
  });

  test("a link without a token offers a new one instead", () => {
    render(<ResetLinkPage />);

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("alert").textContent).toBe(
      "That reset link is incomplete. Ask for a new one.",
    );
    expect(
      screen
        .getByRole("link", { name: "Ask for a new reset link" })
        .getAttribute("href"),
    ).toBe("/forgot-password");
  });
});

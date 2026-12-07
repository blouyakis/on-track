import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import SignInPage from "@/app/sign-in/page";

vi.mock("@/app/auth-actions", () => ({ signIn: vi.fn(), signUp: vi.fn() }));

afterEach(cleanup);

// The logo is decorative: the heading's name stays "OnTrack".
function expectLogoBesideTitle() {
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("OnTrack");
  const logo = heading.querySelector("img");
  expect(logo?.getAttribute("src")).toBe("/logo.svg");
  expect(logo?.getAttribute("alt")).toBe("");
  expect(logo?.getAttribute("width")).toBe("32");
  expect(logo?.getAttribute("height")).toBe("32");
}

describe("the OnTrack title", () => {
  test("shows the logo beside OnTrack on signed-in pages", () => {
    render(<AppShell>content</AppShell>);
    expectLogoBesideTitle();
  });

  test("shows the logo beside OnTrack on the sign-in page", () => {
    render(<SignInPage />);
    expectLogoBesideTitle();
  });
});

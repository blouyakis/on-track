import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MainNav } from "@/components/main-nav";

const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

afterEach(cleanup);

function link(name: string) {
  return screen.getByRole("link", { name });
}

describe("MainNav", () => {
  test("links to your projects and your account", () => {
    render(<MainNav />);

    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
    expect(link("Your projects").getAttribute("href")).toBe("/");
    expect(link("Account").getAttribute("href")).toBe("/account");
  });

  test("marks the page you are on", () => {
    pathname.current = "/account";
    render(<MainNav />);

    expect(link("Account").getAttribute("aria-current")).toBe("page");
    expect(link("Your projects").getAttribute("aria-current")).toBeNull();
  });

  // A project belongs under "Your projects", so that item stays marked.
  test("marks Your projects on a project's pages", () => {
    pathname.current = "/projects/some-id/dashboard";
    render(<MainNav />);

    expect(link("Your projects").getAttribute("aria-current")).toBe("page");
    expect(link("Account").getAttribute("aria-current")).toBeNull();
  });
});

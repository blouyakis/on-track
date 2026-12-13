import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import ErrorPage from "@/app/error";
import NotFound from "@/app/not-found";
import { AppShell } from "@/components/app-shell";

afterEach(cleanup);

describe("the error page", () => {
  test("says something went wrong and offers to try again", () => {
    const retry = vi.fn();
    render(<ErrorPage error={new Error("boom")} retry={retry} />);

    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  // Server details, and anything from an entry, stay out of the page.
  test("never shows the error's message", () => {
    render(
      <ErrorPage
        error={new Error("relation entries: secret")}
        retry={vi.fn()}
      />,
    );
    expect(screen.queryByText(/secret/)).toBeNull();
  });
});

describe("the not-found page", () => {
  test("says the page was not found and links home", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeTruthy();
    const home = screen.getByRole("link", { name: "Go to your projects" });
    expect(home.getAttribute("href")).toBe("/");
  });
});

describe("the loading state", () => {
  test("is announced as a status while a page loads", () => {
    const Never = () => {
      throw new Promise(() => {});
    };
    render(
      <AppShell>
        <Never />
      </AppShell>,
    );

    expect(screen.getByRole("status").textContent).toContain("Loading…");
  });
});

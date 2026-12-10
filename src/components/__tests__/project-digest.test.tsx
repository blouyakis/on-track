import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { DigestState } from "@/app/digest-state";
import { ProjectDigest } from "@/components/project-digest";
import { requestProjectDigest } from "@/components/request-digest";

// The request to the digest route is replaced: these tests cover what the
// section renders.
vi.mock("@/components/request-digest", () => ({
  requestProjectDigest: vi.fn(),
}));

const action = vi.mocked(requestProjectDigest);

function result(overrides: Partial<DigestState>): DigestState {
  return {
    status: "ready",
    digest: null,
    notice: null,
    message: null,
    runsLeft: null,
    ...overrides,
  };
}

function button() {
  return screen.getByRole("button", { name: "Get digest" });
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("ProjectDigest", () => {
  test("says that entry text is sent to an external AI provider", () => {
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    expect(screen.getByText(/external AI provider/)).toBeTruthy();
  });

  test("shows how many digests this member has left today", () => {
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    expect(screen.getByText("2 digests left today")).toBeTruthy();
  });

  test("uses the singular for one left", () => {
    render(<ProjectDigest projectId="p1" initialRunsLeft={1} />);

    expect(screen.getByText("1 digest left today")).toBeTruthy();
  });

  test("shows no count when it could not be loaded", () => {
    render(<ProjectDigest projectId="p1" initialRunsLeft={null} />);

    expect(screen.queryByText(/left today/)).toBeNull();
    expect(button()).toBeTruthy();
  });

  test("disables the button when none are left", () => {
    render(<ProjectDigest projectId="p1" initialRunsLeft={0} />);

    expect((button() as HTMLButtonElement).disabled).toBe(true);
  });

  test("asks for this project's digest and shows it with the new count", async () => {
    action.mockResolvedValue(
      result({
        status: "ready",
        digest: "cara@example.com built the button.",
        runsLeft: 1,
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(
        screen.getByText("cara@example.com built the button."),
      ).toBeTruthy(),
    );
    expect(action.mock.calls[0][0]).toBe("p1");
    expect(screen.getByText("1 digest left today")).toBeTruthy();
  });

  // Security review on #132: the hours come from the server's numbers, in a
  // table of their own, not from the model's text.
  test("shows the hours comparison as a table from the server's numbers", async () => {
    action.mockResolvedValue(
      result({
        digest: "Summary.",
        runsLeft: 1,
        hours: [
          {
            member: "cara@example.com",
            plannedHours: 10,
            loggedHours: 3.5,
            plannedMinusLogged: 6.5,
          },
          {
            member: "carl@example.com (removed)",
            plannedHours: null,
            loggedHours: 2,
            plannedMinusLogged: null,
          },
        ],
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    fireEvent.click(button());

    const table = await screen.findByRole("table", {
      name: "Planned and logged hours, all time",
    });
    const rows = Array.from(table.querySelectorAll("tbody tr")).map((row) =>
      Array.from(row.querySelectorAll("th, td")).map(
        (cell) => cell.textContent,
      ),
    );
    expect(rows).toEqual([
      ["cara@example.com", "10", "3.5", "6.5"],
      ["carl@example.com (removed)", "Not set", "2", "Not set"],
    ]);
  });

  test("shows the notice when entries were left out", async () => {
    action.mockResolvedValue(
      result({
        digest: "Summary.",
        notice: "5 older entries were left out.",
        runsLeft: 0,
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={1} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(screen.getByText("5 older entries were left out.")).toBeTruthy(),
    );
  });

  // The digest is model output: it is shown as text, never as HTML.
  test("shows the digest as plain text", async () => {
    action.mockResolvedValue(
      result({ digest: "<img src=x onerror=alert(1)> done", runsLeft: 1 }),
    );
    const { container } = render(
      <ProjectDigest projectId="p1" initialRunsLeft={2} />,
    );

    fireEvent.click(button());

    await waitFor(() =>
      expect(
        screen.getByText("<img src=x onerror=alert(1)> done"),
      ).toBeTruthy(),
    );
    expect(container.querySelector("img")).toBeNull();
  });

  test("shows an error as an alert and keeps the button", async () => {
    action.mockResolvedValue(
      result({
        status: "error",
        message:
          "The digest took too long. This attempt counts toward today's 2.",
        runsLeft: 1,
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe(
        "The digest took too long. This attempt counts toward today's 2.",
      ),
    );
    expect(button()).toBeTruthy();
    expect(screen.getByText("1 digest left today")).toBeTruthy();
  });

  test("shows the limit message and disables the button", async () => {
    action.mockResolvedValue(
      result({
        status: "limit",
        message:
          "You've used today's 2 digests. Try again after the daily reset.",
        runsLeft: 0,
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={1} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(
        "Try again after the daily reset.",
      ),
    );
    expect((button() as HTMLButtonElement).disabled).toBe(true);
  });

  test("says when there are no recent entries, and keeps the count", async () => {
    action.mockResolvedValue(
      result({
        status: "empty",
        message: "There are no entries from the last 7 days to describe.",
        runsLeft: null,
      }),
    );
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(
        screen.getByText(
          "There are no entries from the last 7 days to describe.",
        ),
      ).toBeTruthy(),
    );
    expect(screen.getByText("2 digests left today")).toBeTruthy();
  });

  test("a failed request shows a readable message", async () => {
    action.mockRejectedValue(new Error("network down"));
    render(<ProjectDigest projectId="p1" initialRunsLeft={2} />);

    fireEvent.click(button());

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe(
        "The digest could not be made. Try again.",
      ),
    );
  });
});

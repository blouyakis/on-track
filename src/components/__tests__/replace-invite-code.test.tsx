import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { replaceInviteCode } from "@/app/member-actions";
import { ReplaceInviteCode } from "@/components/replace-invite-code";

// The server action is replaced: these tests cover what the button renders
// and what it sends.
vi.mock("@/app/member-actions", () => ({
  removeMember: vi.fn(),
  replaceInviteCode: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(replaceInviteCode).mockResolvedValue({
    status: "done",
    message: "The invite code was replaced. The old code no longer works.",
  });
});
afterEach(cleanup);

function confirmForm() {
  const form = screen
    .getByRole("button", { name: "Replace the code" })
    .closest("form");
  if (!form) throw new Error("The confirm button is not inside a form.");
  return form;
}

describe("ReplaceInviteCode", () => {
  test("asks first, saying the current code stops working", () => {
    render(<ReplaceInviteCode projectId="project-id" />);

    fireEvent.click(screen.getByRole("button", { name: "Replace code" }));

    expect(
      screen.getByText(/The current code stops working at once/),
    ).toBeTruthy();
    expect(replaceInviteCode).not.toHaveBeenCalled();
  });

  test("Cancel closes the confirmation without sending anything", () => {
    render(<ReplaceInviteCode projectId="project-id" />);
    fireEvent.click(screen.getByRole("button", { name: "Replace code" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("button", { name: "Replace the code" }),
    ).toBeNull();
    expect(replaceInviteCode).not.toHaveBeenCalled();
  });

  test("confirming sends the project and shows the result", async () => {
    render(<ReplaceInviteCode projectId="project-id" />);
    fireEvent.click(screen.getByRole("button", { name: "Replace code" }));

    fireEvent.submit(confirmForm());

    await waitFor(() => expect(replaceInviteCode).toHaveBeenCalled());
    expect(vi.mocked(replaceInviteCode).mock.calls[0][0]).toBe("project-id");
    expect(
      await screen.findByText(
        "The invite code was replaced. The old code no longer works.",
      ),
    ).toBeTruthy();
  });

  test("shows the action's error", async () => {
    vi.mocked(replaceInviteCode).mockResolvedValue({
      status: "error",
      message: "The invite code could not be replaced. Try again.",
    });
    render(<ReplaceInviteCode projectId="project-id" />);
    fireEvent.click(screen.getByRole("button", { name: "Replace code" }));

    fireEvent.submit(confirmForm());

    expect((await screen.findByRole("alert")).textContent).toBe(
      "The invite code could not be replaced. Try again.",
    );
  });
});

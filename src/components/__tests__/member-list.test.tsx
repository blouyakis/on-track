import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { removeMember } from "@/app/member-actions";
import { MemberList, type ListedContributor } from "@/components/member-list";

// The server action is replaced: these tests cover what the list renders
// and what it sends.
vi.mock("@/app/member-actions", () => ({
  removeMember: vi.fn(),
  replaceInviteCode: vi.fn(),
}));

const CARL: ListedContributor = {
  userId: "carl-id",
  email: "carl@example.com",
  removed: false,
};
const RITA: ListedContributor = {
  userId: "rita-id",
  email: "rita@example.com",
  removed: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(removeMember).mockResolvedValue({
    status: "done",
    message: "The contributor was removed.",
  });
});
afterEach(cleanup);

function renderList(contributors = [CARL, RITA]) {
  render(<MemberList projectId="project-id" contributors={contributors} />);
}

function openConfirmation() {
  fireEvent.click(
    screen.getByRole("button", { name: "Remove carl@example.com" }),
  );
}

function confirmForm() {
  const form = screen
    .getByRole("button", { name: "Confirm removing carl@example.com" })
    .closest("form");
  if (!form) throw new Error("The confirm button is not inside a form.");
  return form;
}

describe("MemberList", () => {
  test("lists each contributor; a removed one is marked and has no Remove button", () => {
    renderList();

    expect(screen.getByText("carl@example.com")).toBeTruthy();
    expect(screen.getByText("rita@example.com (removed)")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove carl@example.com" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Remove rita@example.com" }),
    ).toBeNull();
  });

  test("says so when nobody has joined", () => {
    renderList([]);

    expect(screen.getByText("No contributors have joined yet.")).toBeTruthy();
  });

  test("Remove asks first, and nothing is sent until it is confirmed", () => {
    renderList();

    openConfirmation();

    expect(removeMember).not.toHaveBeenCalled();
    const form = within(confirmForm());
    expect(
      form.getByText(/They lose access to this project at once/),
    ).toBeTruthy();
    expect(
      form.getByText("They can rejoin with the current invite code"),
    ).toBeTruthy();
  });

  test("offers to replace the code in the same step, unchecked by default", () => {
    renderList();
    openConfirmation();

    const box = screen.getByLabelText(
      "Also replace the invite code so they cannot rejoin",
    ) as HTMLInputElement;
    expect(box.type).toBe("checkbox");
    expect(box.name).toBe("replace_code");
    expect(box.checked).toBe(false);
  });

  test("Cancel closes the confirmation without sending anything", () => {
    renderList();
    openConfirmation();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("button", {
        name: "Confirm removing carl@example.com",
      }),
    ).toBeNull();
    expect(removeMember).not.toHaveBeenCalled();
  });

  test("confirming sends the project, the contributor and the checkbox", async () => {
    renderList();
    openConfirmation();
    fireEvent.click(
      screen.getByLabelText(
        "Also replace the invite code so they cannot rejoin",
      ),
    );

    fireEvent.submit(confirmForm());

    await waitFor(() => expect(removeMember).toHaveBeenCalled());
    const [projectId, contributorId, , formData] =
      vi.mocked(removeMember).mock.calls[0];
    expect(projectId).toBe("project-id");
    expect(contributorId).toBe("carl-id");
    expect((formData as FormData).get("replace_code")).toBe("on");
    expect(
      await screen.findByText("The contributor was removed."),
    ).toBeTruthy();
  });

  test("shows the action's error", async () => {
    vi.mocked(removeMember).mockResolvedValue({
      status: "error",
      message: "Only the project's overseer can remove a contributor.",
    });
    renderList();
    openConfirmation();

    fireEvent.submit(confirmForm());

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Only the project's overseer can remove a contributor.",
    );
  });
});

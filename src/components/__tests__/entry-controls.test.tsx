import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { deleteEntry, updateEntry } from "@/app/actions";
import { EntryControls } from "@/components/entry-controls";
import type { EntryRow } from "@/components/entry-list";

// The server actions are replaced: these tests cover what the controls show
// and when they call the actions.
vi.mock("@/app/actions", () => ({
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  deleteEntry: vi.fn(),
}));

afterEach(cleanup);

const entry: EntryRow = {
  id: "entry-id",
  author_id: "carl-id",
  entry_date: "2026-11-14",
  hours: 1.5,
  type: "meeting",
  details: "Weekly sync.",
  link: null,
  attendees: "Carl, Cara",
  decisions: null,
  action_items: null,
  created_at: "2026-11-14T12:00:00Z",
};

function renderControls() {
  return render(
    <EntryControls entry={entry}>
      <p>The entry as the log shows it.</p>
    </EntryControls>,
  );
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

describe("EntryControls, editing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("shows the entry with Edit and Delete buttons", () => {
    renderControls();

    expect(screen.getByText("The entry as the log shows it.")).not.toBeNull();
    expect(button("Edit")).not.toBeNull();
    expect(button("Delete")).not.toBeNull();
  });

  test("Edit opens the edit form in place of the entry, with its values", () => {
    renderControls();

    fireEvent.click(button("Edit"));

    expect(screen.queryByText("The entry as the log shows it.")).toBeNull();
    expect(button("Save changes")).not.toBeNull();
    expect((screen.getByLabelText("Attendees") as HTMLInputElement).value).toBe(
      "Carl, Cara",
    );
  });

  test("Cancel closes the edit form and saves nothing", () => {
    renderControls();

    fireEvent.click(button("Edit"));
    fireEvent.click(button("Cancel"));

    expect(screen.getByText("The entry as the log shows it.")).not.toBeNull();
    expect(updateEntry).not.toHaveBeenCalled();
  });

  test("closes the edit form once the changes are saved", async () => {
    vi.mocked(updateEntry).mockResolvedValue({
      status: "success",
      message: "Entry updated.",
      fieldErrors: {},
      values: null,
    });
    renderControls();

    fireEvent.click(button("Edit"));
    const form = button("Save changes").closest("form");
    if (!form) throw new Error("Save changes is not inside a form.");
    fireEvent.submit(form);

    await waitFor(() =>
      expect(screen.getByText("The entry as the log shows it.")).not.toBeNull(),
    );
  });
});

describe("EntryControls, deleting after a confirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("Delete only asks for a confirmation and deletes nothing", () => {
    renderControls();

    fireEvent.click(button("Delete"));

    expect(screen.getByText("Delete this entry?")).not.toBeNull();
    expect(button("Yes, delete")).not.toBeNull();
    expect(deleteEntry).not.toHaveBeenCalled();
  });

  test("Cancel closes the confirmation and deletes nothing", () => {
    renderControls();

    fireEvent.click(button("Delete"));
    fireEvent.click(button("Cancel"));

    expect(screen.queryByText("Delete this entry?")).toBeNull();
    expect(button("Delete")).not.toBeNull();
    expect(deleteEntry).not.toHaveBeenCalled();
  });

  test("Yes, delete sends the entry's id to deleteEntry", async () => {
    vi.mocked(deleteEntry).mockResolvedValue({
      status: "success",
      message: "Entry deleted.",
    });
    renderControls();

    fireEvent.click(button("Delete"));
    fireEvent.click(button("Yes, delete"));

    await waitFor(() => expect(deleteEntry).toHaveBeenCalledTimes(1));
    expect(vi.mocked(deleteEntry).mock.calls[0][0]).toBe("entry-id");
  });

  test("shows the server's message when the entry could not be deleted", async () => {
    vi.mocked(deleteEntry).mockResolvedValue({
      status: "error",
      message: "This entry does not exist, or you cannot change it.",
    });
    renderControls();

    fireEvent.click(button("Delete"));
    fireEvent.click(button("Yes, delete"));

    expect(
      await screen.findByText(
        "This entry does not exist, or you cannot change it.",
      ),
    ).not.toBeNull();
  });
});

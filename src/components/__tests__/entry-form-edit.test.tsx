import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createEntry, updateEntry } from "@/app/actions";
import { initialEntryFormState } from "@/app/entry-form-state";
import { EntryForm } from "@/components/entry-form";
import type { EntryRow } from "@/components/entry-list";

// The server actions are replaced: these tests cover what the form renders
// and which action it sends to.
vi.mock("@/app/actions", () => ({
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
}));

afterEach(cleanup);

const meeting: EntryRow = {
  id: "entry-id",
  author_id: "carl-id",
  entry_date: "2026-11-14",
  hours: 1.5,
  type: "meeting",
  details: "Weekly sync.",
  link: "https://example.com/notes",
  attendees: "Carl, Cara",
  decisions: "Use Supabase Auth.",
  action_items: "Carl: write the seed.",
  created_at: "2026-11-14T12:00:00Z",
};

function field(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement;
}

function submit() {
  const form = field("Date").closest("form");
  if (!form) throw new Error("The date field is not inside a form.");
  fireEvent.submit(form);
}

describe("EntryForm, editing an entry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("starts with the entry's values, including the meeting fields", () => {
    render(<EntryForm entry={meeting} />);

    expect(field("Date").value).toBe("2026-11-14");
    expect(field("Hours").value).toBe("1.5");
    expect((screen.getByLabelText("Type") as HTMLSelectElement).value).toBe(
      "meeting",
    );
    expect(field("Details").value).toBe("Weekly sync.");
    expect(field("Link (optional)").value).toBe("https://example.com/notes");
    expect(field("Attendees").value).toBe("Carl, Cara");
    expect(field("Decisions made").value).toBe("Use Supabase Auth.");
    expect(field("Action items").value).toBe("Carl: write the seed.");
  });

  test("starts a work entry with no meeting fields and an empty link", () => {
    render(
      <EntryForm
        entry={{
          ...meeting,
          type: "work",
          link: null,
          attendees: null,
          decisions: null,
          action_items: null,
        }}
      />,
    );

    expect(field("Link (optional)").value).toBe("");
    expect(screen.queryByLabelText("Attendees")).toBeNull();
  });

  test("has a Save changes button instead of Add entry", () => {
    render(<EntryForm entry={meeting} />);

    const button = screen.getByRole("button", { name: "Save changes" });
    expect((button as HTMLButtonElement).type).toBe("submit");
    expect(screen.queryByRole("button", { name: "Add entry" })).toBeNull();
  });

  test("submits to updateEntry with the entry's id, not to createEntry", async () => {
    vi.mocked(updateEntry).mockResolvedValue(initialEntryFormState);
    render(<EntryForm entry={meeting} />);

    submit();

    await waitFor(() => expect(updateEntry).toHaveBeenCalledTimes(1));
    const [entryId, , formData] = vi.mocked(updateEntry).mock.calls[0];
    expect(entryId).toBe("entry-id");
    expect(formData).toBeInstanceOf(FormData);
    expect(createEntry).not.toHaveBeenCalled();
  });

  test("has no entry, project, author or role field in the form", () => {
    const { container } = render(<EntryForm entry={meeting} />);

    for (const name of ["id", "entry_id", "project_id", "author_id", "role"]) {
      expect(container.querySelector(`[name="${name}"]`)).toBeNull();
    }
  });

  test("tells the caller when the changes are saved", async () => {
    vi.mocked(updateEntry).mockResolvedValue({
      status: "success",
      message: "Entry updated.",
      fieldErrors: {},
      values: null,
    });
    const onSaved = vi.fn();
    render(<EntryForm entry={meeting} onSaved={onSaved} />);

    submit();

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  test("shows the server's messages and does not close on an error", async () => {
    vi.mocked(updateEntry).mockResolvedValue({
      status: "error",
      message: "This entry does not exist, or you cannot change it.",
      fieldErrors: { hours: "Hours cannot be more than 24." },
      values: {
        date: "2026-11-14",
        hours: "25",
        details: "Weekly sync.",
        link: "",
        attendees: "",
        decisions: "",
        action_items: "",
      },
    });
    const onSaved = vi.fn();
    render(<EntryForm entry={meeting} onSaved={onSaved} />);

    submit();

    expect(
      await screen.findByText("Hours cannot be more than 24."),
    ).not.toBeNull();
    expect(
      screen.getByText("This entry does not exist, or you cannot change it."),
    ).not.toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });

  test("has a Cancel button that tells the caller", () => {
    const onCancel = vi.fn();
    render(<EntryForm entry={meeting} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

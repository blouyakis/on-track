import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { EntryList, type EntryRow } from "@/components/entry-list";

afterEach(cleanup);

const CARL = { id: "carl-id", email: "carl@example.com" };
const CARA = { id: "cara-id", email: "cara@example.com" };

const EMAILS = new Map([
  [CARL.id, CARL.email],
  [CARA.id, CARA.email],
]);

function entry(overrides: Partial<EntryRow>): EntryRow {
  return {
    id: "entry-id",
    author_id: CARL.id,
    entry_date: "2026-11-14",
    hours: 1.5,
    type: "work",
    details: "Wrote the migration.",
    link: null,
    attendees: null,
    decisions: null,
    action_items: null,
    created_at: "2026-11-14T12:00:00Z",
    ...overrides,
  };
}

// The list item that holds the entry with these details.
function item(details: string): HTMLElement {
  const li = screen.getByText(details).closest("li");
  if (!li) throw new Error("The entry is not inside a list item.");
  return li;
}

describe("EntryList, who logged each entry", () => {
  test("shows the email of the contributor who logged the entry", () => {
    render(
      <EntryList
        entries={[
          entry({ id: "e1", author_id: CARA.id, details: "Cara's entry." }),
        ]}
        currentUserId={CARL.id}
        authorEmails={EMAILS}
      />,
    );

    expect(within(item("Cara's entry.")).getByText(CARA.email)).toBeTruthy();
  });

  test("shows each entry's own author when several people have logged", () => {
    render(
      <EntryList
        entries={[
          entry({ id: "e1", author_id: CARA.id, details: "Cara's entry." }),
          entry({ id: "e2", author_id: CARL.id, details: "Carl's entry." }),
        ]}
        currentUserId="overseer-id"
        authorEmails={EMAILS}
      />,
    );

    expect(within(item("Cara's entry.")).getByText(CARA.email)).toBeTruthy();
    expect(within(item("Cara's entry.")).queryByText(CARL.email)).toBeNull();
    expect(within(item("Carl's entry.")).getByText(CARL.email)).toBeTruthy();
    expect(within(item("Carl's entry.")).queryByText(CARA.email)).toBeNull();
  });

  test("marks the signed-in user's own entries", () => {
    render(
      <EntryList
        entries={[
          entry({ id: "e1", author_id: CARL.id, details: "Carl's entry." }),
          entry({ id: "e2", author_id: CARA.id, details: "Cara's entry." }),
        ]}
        currentUserId={CARL.id}
        authorEmails={EMAILS}
      />,
    );

    expect(
      within(item("Carl's entry.")).getByText(`${CARL.email} (you)`),
    ).toBeTruthy();
    expect(within(item("Cara's entry.")).queryByText(/\(you\)/)).toBeNull();
  });

  // For example when the list of members could not be loaded.
  test("falls back to You and Teammate when an author's email is not known", () => {
    render(
      <EntryList
        entries={[
          entry({ id: "e1", author_id: CARL.id, details: "Carl's entry." }),
          entry({ id: "e2", author_id: CARA.id, details: "Cara's entry." }),
        ]}
        currentUserId={CARL.id}
        authorEmails={new Map()}
      />,
    );

    expect(within(item("Carl's entry.")).getByText("You")).toBeTruthy();
    expect(within(item("Cara's entry.")).getByText("Teammate")).toBeTruthy();
  });
});

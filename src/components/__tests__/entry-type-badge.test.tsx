import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { EntryTypeBadge } from "@/components/entry-type-badge";
import { ENTRY_TYPES, ENTRY_TYPE_LABELS } from "@/lib/entry-types";

afterEach(cleanup);

function badgeClass(type: string): string {
  const { container } = render(<EntryTypeBadge type={type} />);
  const badge = container.firstElementChild;
  if (!badge) throw new Error("no badge rendered");
  const className = badge.className;
  cleanup();
  return className;
}

describe("EntryTypeBadge", () => {
  test.each(ENTRY_TYPES)("shows the label for %s", (type) => {
    render(<EntryTypeBadge type={type} />);
    expect(screen.getByText(ENTRY_TYPE_LABELS[type]).textContent).toBe(
      ENTRY_TYPE_LABELS[type],
    );
  });

  // The PRD keeps the eleven types separate, so no two share a color.
  test("gives each of the eleven types its own color", () => {
    const classes = ENTRY_TYPES.map(badgeClass);
    expect(new Set(classes).size).toBe(ENTRY_TYPES.length);
  });

  test("shows an unknown type as written, in the neutral color", () => {
    render(<EntryTypeBadge type="brainstorm" />);
    const badge = screen.getByText("brainstorm");
    expect(badge.className).toBe(badgeClass("unknown-too"));
    expect(badge.className).not.toBe(badgeClass("other"));
  });
});

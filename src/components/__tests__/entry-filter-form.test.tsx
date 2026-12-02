import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { EntryFilterForm } from "@/components/entry-filter-form";
import type { EntryFilterError, EntryFilterField } from "@/lib/entry-filters";
import { ENTRY_TYPES, ENTRY_TYPE_LABELS } from "@/lib/entry-types";

afterEach(cleanup);

const ACTION = "/projects/project-id";
const CONTRIBUTORS = [
  { id: "cara-id", email: "cara@example.com" },
  { id: "carl-id", email: "carl@example.com" },
];
const NO_VALUES = { contributor: "", type: "", from: "", to: "" };

function renderForm(
  values: Partial<Record<EntryFilterField, string>> = {},
  errors: EntryFilterError[] = [],
) {
  return render(
    <EntryFilterForm
      action={ACTION}
      contributors={CONTRIBUTORS}
      values={{ ...NO_VALUES, ...values }}
      errors={errors}
    />,
  );
}

function select(label: string) {
  return screen.getByLabelText(label) as HTMLSelectElement;
}

function input(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement;
}

function options(label: string) {
  return Array.from(select(label).options).map((option) => ({
    value: option.value,
    text: option.text,
  }));
}

describe("EntryFilterForm, the fields", () => {
  test("offers every contributor of the project, by email", () => {
    renderForm();

    expect(options("Contributor")).toEqual([
      { value: "", text: "All contributors" },
      { value: "cara-id", text: "cara@example.com" },
      { value: "carl-id", text: "carl@example.com" },
    ]);
  });

  test("offers each of the eleven entry types, in the PRD's order", () => {
    renderForm();

    expect(options("Type")).toEqual([
      { value: "", text: "All types" },
      ...ENTRY_TYPES.map((type) => ({
        value: type,
        text: ENTRY_TYPE_LABELS[type],
      })),
    ]);
  });

  test("has a start and an end date for the range", () => {
    renderForm();

    expect(input("From").type).toBe("date");
    expect(input("To").type).toBe("date");
  });

  // The filters go in the URL, so a filtered log can be reloaded or shared
  // with a teammate, and the form works before JavaScript has loaded.
  test("sends the filters to the project's page as URL parameters", () => {
    renderForm();

    const form = screen.getByRole("form", { name: "Filter the log" });
    expect(form.getAttribute("action")).toBe(ACTION);
    expect((form as HTMLFormElement).method).toBe("get");
    expect(select("Contributor").name).toBe("contributor");
    expect(select("Type").name).toBe("type");
    expect(input("From").name).toBe("from");
    expect(input("To").name).toBe("to");
    expect(screen.getByRole("button", { name: "Apply filters" })).toBeTruthy();
  });
});

describe("EntryFilterForm, the filters in use", () => {
  test("selects nothing when no filter is set", () => {
    renderForm();

    expect(select("Contributor").value).toBe("");
    expect(select("Type").value).toBe("");
    expect(input("From").value).toBe("");
    expect(input("To").value).toBe("");
  });

  test("shows the filters that are set", () => {
    renderForm({
      contributor: "carl-id",
      type: "sprint_planning",
      from: "2026-11-01",
      to: "2026-11-30",
    });

    expect(select("Contributor").value).toBe("carl-id");
    expect(select("Type").value).toBe("sprint_planning");
    expect(input("From").value).toBe("2026-11-01");
    expect(input("To").value).toBe("2026-11-30");
  });

  // Moving between two filtered views of the log re-renders the same form.
  test("shows the new filters when they change", () => {
    const { rerender } = renderForm({ type: "work", from: "2026-11-01" });

    rerender(
      <EntryFilterForm
        action={ACTION}
        contributors={CONTRIBUTORS}
        values={{ ...NO_VALUES, type: "meeting" }}
        errors={[]}
      />,
    );

    expect(select("Type").value).toBe("meeting");
    expect(input("From").value).toBe("");
  });

  test("links back to the unfiltered log when a filter is set", () => {
    renderForm({ type: "work" });

    const link = screen.getByRole("link", { name: "Clear filters" });
    expect(link.getAttribute("href")).toBe(ACTION);
  });

  test("offers nothing to clear when no filter is set", () => {
    renderForm();

    expect(screen.queryByRole("link", { name: "Clear filters" })).toBeNull();
  });
});

describe("EntryFilterForm, rejected values", () => {
  test("shows no error when every value was accepted", () => {
    renderForm({ type: "work" });

    expect(select("Type").getAttribute("aria-invalid")).not.toBe("true");
    expect(screen.queryByText(/Choose|Enter|must be/)).toBeNull();
  });

  test("shows each error with the field it is about", () => {
    renderForm({ type: "task", from: "2026-11-20", to: "2026-11-10" }, [
      { field: "type", message: "Choose a type from the list." },
      {
        field: "from",
        message: "The start date must be on or before the end date.",
      },
    ]);

    expect(select("Type").getAttribute("aria-invalid")).toBe("true");
    expect(select("Type").getAttribute("aria-describedby")).toBe(
      screen.getByText("Choose a type from the list.").id,
    );
    expect(input("From").getAttribute("aria-invalid")).toBe("true");
    expect(input("From").getAttribute("aria-describedby")).toBe(
      screen.getByText("The start date must be on or before the end date.").id,
    );
    expect(input("To").getAttribute("aria-invalid")).not.toBe("true");
    expect(select("Contributor").getAttribute("aria-invalid")).not.toBe("true");
  });

  // A value that is not on the list cannot be selected, so the field goes
  // back to "all" and the error says why.
  test("selects nothing for a type that is not on the list", () => {
    renderForm({ type: "task" }, [
      { field: "type", message: "Choose a type from the list." },
    ]);

    expect(select("Type").value).toBe("");
  });

  test("keeps a rejected date range in the fields, to be corrected", () => {
    renderForm({ from: "2026-11-20", to: "2026-11-10" }, [
      {
        field: "from",
        message: "The start date must be on or before the end date.",
      },
    ]);

    expect(input("From").value).toBe("2026-11-20");
    expect(input("To").value).toBe("2026-11-10");
  });
});

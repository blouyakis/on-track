import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setPlannedHours } from "@/app/dashboard-actions";
import type { PlannedHoursFormState } from "@/app/planned-hours-form-state";
import { PlannedHoursForm } from "@/components/planned-hours-form";

// The server action is replaced: these tests cover what the form renders
// and what it sends.
vi.mock("@/app/dashboard-actions", () => ({ setPlannedHours: vi.fn() }));

const PROPS = {
  projectId: "project-id",
  contributorId: "carl-id",
  contributorEmail: "carl@example.com",
};

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

function field() {
  return screen.getByLabelText(
    "Planned hours for carl@example.com",
  ) as HTMLInputElement;
}

function submit() {
  const form = screen
    .getByRole("button", { name: "Save planned hours for carl@example.com" })
    .closest("form");
  if (!form) throw new Error("The button is not inside a form.");
  fireEvent.submit(form);
}

function state(overrides: Partial<PlannedHoursFormState>) {
  return {
    status: "error",
    message: null,
    fieldError: null,
    value: "",
    ...overrides,
  } satisfies PlannedHoursFormState;
}

describe("PlannedHoursForm", () => {
  test("shows the saved planned hours in a field named for the contributor", () => {
    render(<PlannedHoursForm {...PROPS} plannedHours={12.5} />);

    expect(field().value).toBe("12.5");
    expect(field().name).toBe("planned_hours");
    expect(field().min).toBe("0");
    expect(field().max).toBe("10000");
  });

  test("an unset plan is an empty field", () => {
    render(<PlannedHoursForm {...PROPS} plannedHours={null} />);

    expect(field().value).toBe("");
    expect(field().placeholder).toBe("Not set");
  });

  test("sends the project, the contributor and the typed hours to the action", async () => {
    vi.mocked(setPlannedHours).mockResolvedValue(state({ status: "idle" }));
    render(<PlannedHoursForm {...PROPS} plannedHours={null} />);

    fireEvent.change(field(), { target: { value: "20" } });
    submit();

    await waitFor(() => expect(setPlannedHours).toHaveBeenCalledTimes(1));
    const [projectId, contributorId, , formData] =
      vi.mocked(setPlannedHours).mock.calls[0];
    expect(projectId).toBe("project-id");
    expect(contributorId).toBe("carl-id");
    expect(formData.get("planned_hours")).toBe("20");
  });

  test("shows the server's error for the field, tied to it", async () => {
    vi.mocked(setPlannedHours).mockResolvedValue(
      state({ fieldError: "Planned hours cannot be negative.", value: "-1" }),
    );
    render(<PlannedHoursForm {...PROPS} plannedHours={null} />);

    submit();

    const error = await screen.findByText("Planned hours cannot be negative.");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().getAttribute("aria-describedby")).toBe(error.id);
  });

  test("shows a refused or failed save as an alert", async () => {
    vi.mocked(setPlannedHours).mockResolvedValue(
      state({
        message: "The planned hours could not be saved. Try again.",
        value: "20",
      }),
    );
    render(<PlannedHoursForm {...PROPS} plannedHours={null} />);

    submit();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(
      "The planned hours could not be saved. Try again.",
    );
  });

  test("says when the planned hours are saved", async () => {
    vi.mocked(setPlannedHours).mockResolvedValue(
      state({ status: "saved", message: "Planned hours saved.", value: "20" }),
    );
    render(<PlannedHoursForm {...PROPS} plannedHours={null} />);

    submit();

    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Planned hours saved.");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

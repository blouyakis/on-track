import { describe, expect, test } from "vitest";
import { toSummaryMembers } from "@/lib/summary-members";

// Rows as project_members() returns them, ordered by email.
const members = [
  { user_id: "cara", email: "cara@example.com", role: "contributor" },
  { user_id: "carl", email: "carl@example.com", role: "contributor" },
  { user_id: "olivia", email: "olivia@example.com", role: "overseer" },
];

describe("toSummaryMembers", () => {
  test("keeps every contributor, in the members' order, with their planned hours", () => {
    const planned = [
      { user_id: "carl", planned_hours: 20 },
      { user_id: "cara", planned_hours: 12.5 },
    ];

    expect(toSummaryMembers(members, planned)).toEqual([
      { userId: "cara", email: "cara@example.com", plannedHours: 12.5 },
      { userId: "carl", email: "carl@example.com", plannedHours: 20 },
    ]);
  });

  // The overseer logs no entries, so is not a contributor in the summary.
  test("leaves out the overseer", () => {
    const result = toSummaryMembers(members, []);

    expect(result.map((m) => m.userId)).toEqual(["cara", "carl"]);
  });

  test("planned hours are null when unset or not found", () => {
    const planned = [{ user_id: "cara", planned_hours: null }];

    expect(
      toSummaryMembers(members, planned).map((m) => m.plannedHours),
    ).toEqual([null, null]);
  });

  // numeric columns can reach the app as text.
  test("planned hours given as numeric text become numbers", () => {
    const planned = [
      { user_id: "cara", planned_hours: "7.50" },
      { user_id: "carl", planned_hours: "not a number" },
    ];

    expect(
      toSummaryMembers(members, planned).map((m) => m.plannedHours),
    ).toEqual([7.5, null]);
  });

  test("a role the app does not know is not a contributor", () => {
    const odd = [{ user_id: "x", email: "x@example.com", role: "admin" }];

    expect(toSummaryMembers(odd, [])).toEqual([]);
  });

  // A removed contributor stays in the summary, marked as removed, with
  // their planned hours (#81).
  test("keeps a removed contributor, marked as removed, with their planned hours", () => {
    const withRemoved = [
      ...members,
      {
        user_id: "rita",
        email: "rita@example.com",
        role: "contributor",
        removed: true,
      },
    ];
    const planned = [{ user_id: "rita", planned_hours: 8 }];

    const result = toSummaryMembers(withRemoved, planned);

    expect(result.find((m) => m.userId === "rita")).toEqual({
      userId: "rita",
      email: "rita@example.com",
      plannedHours: 8,
      removed: true,
    });
    expect(result.find((m) => m.userId === "cara")?.removed).toBeFalsy();
  });
});

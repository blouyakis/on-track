import { describe, expect, test } from "vitest";
import { memberLabel } from "@/lib/member-label";

// A removed contributor's entries stay in the log and the reports, marked
// as from a removed member (PRD, Projects).
describe("memberLabel", () => {
  test("a current member is shown by their email", () => {
    expect(memberLabel({ email: "ana@example.com" })).toBe("ana@example.com");
    expect(memberLabel({ email: "ana@example.com", removed: false })).toBe(
      "ana@example.com",
    );
  });

  test('a removed member is marked "(removed)"', () => {
    expect(memberLabel({ email: "rita@example.com", removed: true })).toBe(
      "rita@example.com (removed)",
    );
  });
});

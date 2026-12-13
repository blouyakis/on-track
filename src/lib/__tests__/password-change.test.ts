import { describe, expect, test } from "vitest";
import { validatePasswordChange } from "@/lib/credentials";

// #43: changing a password on the Account page ("change") and choosing a new
// one after a reset link ("reset").
const NEW = "a-new-password";

describe("validatePasswordChange", () => {
  test("accepts a change with the current password and a matching new one", () => {
    expect(
      validatePasswordChange(
        { current: "old-password", password: NEW, confirm: NEW },
        "change",
      ),
    ).toEqual([]);
  });

  test("accepts a reset without a current password", () => {
    expect(
      validatePasswordChange(
        { current: "", password: NEW, confirm: NEW },
        "reset",
      ),
    ).toEqual([]);
  });

  test("requires the current password for a change", () => {
    expect(
      validatePasswordChange(
        { current: "", password: NEW, confirm: NEW },
        "change",
      ),
    ).toEqual([{ field: "current", message: "Current password is required." }]);
  });

  test.each([
    ["", "New password is required."],
    ["short", "Password must be at least 8 characters."],
    ["x".repeat(73), "Password must be 72 characters or fewer."],
  ])(
    "applies the sign-up rules to the new password (%s)",
    (password, message) => {
      const errors = validatePasswordChange(
        { current: "old-password", password, confirm: password },
        "change",
      );
      expect(errors).toContainEqual({ field: "password", message });
    },
  );

  test("counts the new password's length in bytes", () => {
    const password = "é".repeat(40); // 40 characters, 80 bytes
    expect(
      validatePasswordChange(
        { current: "", password, confirm: password },
        "reset",
      ),
    ).toEqual([
      {
        field: "password",
        message:
          "Password is too long. Accented letters and emoji count as more than one character.",
      },
    ]);
  });

  test("requires the confirmation to match", () => {
    expect(
      validatePasswordChange(
        { current: "", password: NEW, confirm: `${NEW}x` },
        "reset",
      ),
    ).toEqual([{ field: "confirm", message: "The passwords do not match." }]);
  });

  // Spaces are part of a password, so " a-new-password" is a different one.
  test("does not trim before comparing", () => {
    expect(
      validatePasswordChange(
        { current: "", password: NEW, confirm: ` ${NEW}` },
        "reset",
      ),
    ).toEqual([{ field: "confirm", message: "The passwords do not match." }]);
  });

  test("refuses a new password that is the same as the current one", () => {
    expect(
      validatePasswordChange(
        { current: NEW, password: NEW, confirm: NEW },
        "change",
      ),
    ).toEqual([
      {
        field: "password",
        message: "Choose a password different from your current one.",
      },
    ]);
  });

  test("returns every error in form order", () => {
    expect(
      validatePasswordChange(
        { current: "", password: "short", confirm: "other" },
        "change",
      ).map((error) => error.field),
    ).toEqual(["current", "password", "confirm"]);
  });

  // An empty new password already has its message; "do not match" would add
  // nothing.
  test("does not report a mismatch when the new password is missing", () => {
    expect(
      validatePasswordChange(
        { current: "", password: "", confirm: "" },
        "reset",
      ),
    ).toEqual([{ field: "password", message: "New password is required." }]);
  });
});

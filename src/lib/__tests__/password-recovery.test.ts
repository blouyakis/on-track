import { describe, expect, test } from "vitest";
import {
  RECOVERY_WINDOW_SECONDS,
  isRecentRecovery,
} from "@/lib/password-recovery";

// #43: the reset page sets a new password without the current one, so it is
// allowed only right after the user followed a reset link from their email.
// The session's `amr` claim says how and when the user signed in.
const NOW = 1_800_000_000;

describe("isRecentRecovery", () => {
  test("uses a 15-minute window", () => {
    expect(RECOVERY_WINDOW_SECONDS).toBe(15 * 60);
  });

  test.each(["recovery", "otp"])(
    "accepts a %s sign-in from a minute ago",
    (method) => {
      expect(isRecentRecovery([{ method, timestamp: NOW - 60 }], NOW)).toBe(
        true,
      );
    },
  );

  test("accepts a recovery exactly at the end of the window", () => {
    expect(
      isRecentRecovery(
        [{ method: "recovery", timestamp: NOW - RECOVERY_WINDOW_SECONDS }],
        NOW,
      ),
    ).toBe(true);
  });

  test("refuses a recovery one second past the window", () => {
    expect(
      isRecentRecovery(
        [{ method: "recovery", timestamp: NOW - RECOVERY_WINDOW_SECONDS - 1 }],
        NOW,
      ),
    ).toBe(false);
  });

  test("refuses a session signed in with a password", () => {
    expect(
      isRecentRecovery([{ method: "password", timestamp: NOW - 60 }], NOW),
    ).toBe(false);
  });

  test("finds the recovery among other methods", () => {
    expect(
      isRecentRecovery(
        [
          { method: "password", timestamp: NOW - 5000 },
          { method: "recovery", timestamp: NOW - 30 },
        ],
        NOW,
      ),
    ).toBe(true);
  });

  // The short form has no times, so it cannot show the recovery is recent.
  test("refuses the short form without timestamps", () => {
    expect(isRecentRecovery(["recovery"], NOW)).toBe(false);
  });

  test.each([undefined, null, [], "recovery", {}])(
    "refuses a missing or malformed claim (%s)",
    (amr) => {
      expect(isRecentRecovery(amr, NOW)).toBe(false);
    },
  );

  test("refuses a timestamp in the future", () => {
    expect(
      isRecentRecovery([{ method: "recovery", timestamp: NOW + 600 }], NOW),
    ).toBe(false);
  });
});

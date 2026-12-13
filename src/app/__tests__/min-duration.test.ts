import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { atLeast } from "@/app/min-duration";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("atLeast", () => {
  test("waits the minimum when the work is faster", async () => {
    let done = false;
    const result = atLeast(1500, Promise.resolve("fast")).then((value) => {
      done = true;
      return value;
    });

    await vi.advanceTimersByTimeAsync(1499);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe("fast");
  });

  test("does not add time when the work is slower", async () => {
    const slow = new Promise((resolve) => setTimeout(resolve, 3000, "slow"));
    let done = false;
    const result = atLeast(1500, slow).then((value) => {
      done = true;
      return value;
    });

    await vi.advanceTimersByTimeAsync(3000);
    expect(done).toBe(true);
    await expect(result).resolves.toBe("slow");
  });

  // A fast failure must not answer sooner than a success (PR #144 review).
  test("waits the minimum before passing on a failure", async () => {
    let settled = false;
    const result = atLeast(1500, Promise.reject(new Error("network"))).catch(
      (error: Error) => {
        settled = true;
        return error.message;
      },
    );

    await vi.advanceTimersByTimeAsync(1499);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toBe("network");
  });
});

import { describe, expect, test } from "vitest";
import { isUuid } from "@/lib/uuid";

// Project and user ids reach server actions from the browser, so they are
// checked on the server before any database call.
describe("isUuid", () => {
  test.each([
    "10000000-0000-4000-8000-000000000001",
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    // Upper case is the same id.
    "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA",
    // gen_random_uuid() makes version 4, but any version is an id.
    "22222222-2222-1222-8222-222222222222",
  ])("accepts %s", (value) => {
    expect(isUuid(value)).toBe(true);
  });

  test.each([
    "",
    "project-id",
    "10000000-0000-4000-8000-00000000000",
    "10000000-0000-4000-8000-0000000000011",
    "10000000000040008000000000000001",
    "{10000000-0000-4000-8000-000000000001}",
    " 10000000-0000-4000-8000-000000000001",
    "10000000-0000-4000-8000-000000000001\n",
    "g0000000-0000-4000-8000-000000000001",
    "10000000-0000-4000-8000-000000000001' or 1=1 --",
  ])("rejects %j", (value) => {
    expect(isUuid(value)).toBe(false);
  });

  test("rejects anything that is not a string", () => {
    expect(isUuid(null)).toBe(false);
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid(42)).toBe(false);
  });

  // Found by mutation testing (#47): a regex test turns its argument into
  // text, so an array holding one id would read as that id.
  test("rejects an array or object that reads as a UUID", () => {
    const id = "10000000-0000-4000-8000-000000000001";

    expect(isUuid([id])).toBe(false);
    expect(isUuid({ toString: () => id })).toBe(false);
  });
});

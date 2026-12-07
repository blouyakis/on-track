import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { LOGO_SVG } from "@/lib/logo";

const read = (path: string): string =>
  readFileSync(join(process.cwd(), path), "utf8");

describe("LOGO_SVG", () => {
  test("is the same SVG as public/logo.svg, which the app header shows", () => {
    expect(LOGO_SVG).toBe(read("public/logo.svg"));
  });

  test("is the same SVG as src/app/icon.svg, the favicon", () => {
    expect(LOGO_SVG).toBe(read("src/app/icon.svg"));
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, test } from "vitest";

// pdfmake and its fonts are large and run only in the browser, so they must
// be loaded when a report is downloaded, not bundled into every page. This
// reads the source and fails if any module imports pdfmake statically.

const SRC = join(process.cwd(), "src");
const LOADER = "src/components/download-pdf.ts";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) {
      return item.name === "__tests__" ? [] : sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(item.name) ? [path] : [];
  });
}

// A static import or re-export of pdfmake that brings in code. `import type`
// is erased by the compiler, so it is allowed.
const STATIC_IMPORT =
  /^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+["']pdfmake[/"']|^\s*import\s+["']pdfmake[/"']|require\(\s*["']pdfmake[/"']/m;
const DYNAMIC_IMPORT = /import\(\s*["']pdfmake[/"']/;

const files = sourceFiles(SRC).map((path) => ({
  name: relative(process.cwd(), path),
  code: readFileSync(path, "utf8"),
}));

describe("pdfmake stays out of the page bundles", () => {
  test.each([
    `import pdfMake from "pdfmake/build/pdfmake";`,
    `import * as pdfMake from 'pdfmake';`,
    `import "pdfmake/build/vfs_fonts";`,
    `export { createPdf } from "pdfmake/build/pdfmake";`,
    `const pdfMake = require("pdfmake");`,
    `import {\n  createPdf,\n} from "pdfmake/build/pdfmake";`,
  ])("the check catches %s", (code) => {
    expect(STATIC_IMPORT.test(code)).toBe(true);
  });

  test.each([
    `import type { TDocumentDefinitions } from "pdfmake/interfaces";`,
    `const pdfMake = await import("pdfmake/build/pdfmake");`,
  ])("the check allows %s", (code) => {
    expect(STATIC_IMPORT.test(code)).toBe(false);
  });

  test("no source file imports pdfmake statically", () => {
    const offenders = files
      .filter((file) => STATIC_IMPORT.test(file.code))
      .map((file) => file.name);

    expect(offenders).toEqual([]);
  });

  test("only the loader imports pdfmake, and it does so dynamically", () => {
    const importers = files
      .filter((file) => DYNAMIC_IMPORT.test(file.code))
      .map((file) => file.name);

    expect(importers).toEqual([LOADER]);
  });
});

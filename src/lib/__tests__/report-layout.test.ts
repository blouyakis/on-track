import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import type { TDocumentDefinitions } from "pdfmake/interfaces";
import {
  REPORT_FONT,
  REPORT_FONT_FILES,
  REPORT_TABLE_LAYOUT,
  REPORT_TABLE_LAYOUTS,
  buildDetailedReport,
  buildSummaryReport,
  type ReportEntry,
  type ReportInput,
} from "@/lib/report-document";

// A4 in points, the page size both reports use.
const A4 = { width: 595.28, height: 841.89 };

const entry = (id: string, hours = 1): ReportEntry => ({
  id,
  author_id: "ana",
  entry_date: "2026-11-10",
  hours,
  type: "work",
  details: `Details of ${id}`,
  link: null,
  attendees: null,
  decisions: null,
  action_items: null,
  created_at: `2026-11-10T12:00:0${id.length}Z`,
});

const input = (entries: ReportEntry[]): ReportInput => ({
  projectName: "Capstone",
  generatedOn: "2026-12-05",
  range: {},
  members: [{ userId: "ana", email: "ana@example.com", role: "contributor" }],
  entries,
});

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Every canvas shape in a content tree, in document order.
function shapesOf(content: unknown): Node[] {
  if (Array.isArray(content)) return content.flatMap(shapesOf);
  if (!isNode(content)) return [];
  const shapes = Array.isArray(content.canvas)
    ? content.canvas.filter(isNode)
    : [];
  if ("stack" in content) shapes.push(...shapesOf(content.stack));
  return shapes;
}

const reports: [string, (i: ReportInput) => TDocumentDefinitions][] = [
  ["summary", buildSummaryReport],
  ["detailed", buildDetailedReport],
];

describe.each(reports)("the %s report's page", (_name, build) => {
  const report = build(input([entry("a"), entry("bb")]));

  test("is A4, with margins of 56pt so the text sits inside the border", () => {
    expect(report.pageSize).toBe("A4");
    expect(report.pageMargins).toEqual([56, 56, 56, 56]);
  });

  test("has a thin gray border inset 24pt from every edge, on every page", () => {
    expect(shapesOf(report.background)).toEqual([
      {
        type: "rect",
        x: 24,
        y: 24,
        w: A4.width - 48,
        h: A4.height - 48,
        lineWidth: 0.75,
        lineColor: "#9ca3af",
      },
    ]);
  });

  test("is set in the report font", () => {
    expect(report.defaultStyle).toMatchObject({ font: REPORT_FONT });
  });

  test("uses a 10.5pt body with more line spacing", () => {
    expect(report.defaultStyle).toMatchObject({
      fontSize: 10.5,
      lineHeight: 1.3,
    });
  });

  test("draws a divider under the heading, as wide as the text", () => {
    const content = report.content as unknown[];
    const divider = shapesOf(content.slice(0, 5))[0];

    expect(divider).toMatchObject({
      type: "line",
      x1: 0,
      x2: A4.width - 2 * 56,
    });
  });

  test("sizes the heading: a 22pt title, a 14pt project name and 9.5pt gray details", () => {
    expect(report.styles?.title).toMatchObject({ fontSize: 22, bold: true });
    expect(report.styles?.project).toMatchObject({ fontSize: 14 });
    expect(report.styles?.meta).toMatchObject({
      fontSize: 9.5,
      color: "#6b7280",
    });
  });
});

describe("the report font", () => {
  test("is Inter", () => {
    expect(REPORT_FONT).toBe("Inter");
  });

  test.each(["normal", "bold", "italics", "bolditalics"] as const)(
    "has a %s file served from public/fonts",
    (variant) => {
      const path = REPORT_FONT_FILES[variant];

      expect(path).toMatch(/^\/fonts\/[\w-]+\.ttf$/);
      expect(existsSync(join(process.cwd(), "public", path))).toBe(true);
    },
  );
});

describe("the summary report's table", () => {
  const report = buildSummaryReport(input([entry("a", 2)]));
  const table = (report.content as unknown as Node[]).find(
    (node) => "table" in node,
  );
  const body = (table?.table as { body: Node[][] }).body;

  test("uses the report's own table layout, by name, so it stays plain data", () => {
    expect(table?.layout).toBe(REPORT_TABLE_LAYOUT);
  });

  test("shades the header row", () => {
    for (const cell of body[0]) {
      expect(cell).toMatchObject({ fillColor: "#f3f4f6", bold: true });
    }
  });

  test("right-aligns the number columns in every row", () => {
    for (const row of body) {
      expect(row.slice(1).map((cell) => cell.alignment)).toEqual([
        "right",
        "right",
        "right",
        "right",
        "right",
      ]);
    }
  });
});

describe("the report table layout", () => {
  const layout = REPORT_TABLE_LAYOUTS[REPORT_TABLE_LAYOUT];
  // A header, two contributors and the total: lines 0 (top) to 4 (bottom).
  const node = { table: { body: [[], [], [], []] } } as never;
  const width = (i: number) =>
    (layout.hLineWidth as unknown as (i: number, node: never) => number)(
      i,
      node,
    );
  const color = (i: number) =>
    (layout.hLineColor as unknown as (i: number, node: never) => string)(
      i,
      node,
    );

  test("has no vertical lines, so the header fill has no gaps", () => {
    const vLineWidth = layout.vLineWidth as unknown as (
      i: number,
      node: never,
    ) => number;
    for (const i of [0, 1, 2, 3, 4]) expect(vLineWidth(i, node)).toBe(0);
  });

  test("draws no line above the shaded header or below the total", () => {
    expect(width(0)).toBe(0);
    expect(width(4)).toBe(0);
  });

  test("draws a light gray rule under the header, not a thick black one", () => {
    expect(width(1)).toBe(0.75);
    expect(color(1)).toBe("#d1d5db");
  });

  test("draws thin, lighter rules between contributors", () => {
    expect(width(2)).toBe(0.5);
    expect(color(2)).toBe("#e5e7eb");
  });

  test("draws a slightly darker rule above the total", () => {
    expect(width(3)).toBe(0.75);
    expect(color(3)).toBe("#9ca3af");
  });

  test("pads every cell", () => {
    const pad = (key: keyof typeof layout) =>
      (layout[key] as unknown as (i: number, node: never) => number)(0, node);
    expect([
      pad("paddingLeft"),
      pad("paddingRight"),
      pad("paddingTop"),
      pad("paddingBottom"),
    ]).toEqual([8, 8, 6, 6]);
  });
});

describe("the detailed report's entries", () => {
  test("are separated by a light line, with none before the first", () => {
    const report = buildDetailedReport(
      input([entry("a"), entry("bb"), entry("ccc")]),
    );
    const content = report.content as unknown[];
    const lines = shapesOf(content.slice(5)).filter((s) => s.type === "line");

    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toMatchObject({ lineColor: "#e5e7eb" });
    }
  });
});

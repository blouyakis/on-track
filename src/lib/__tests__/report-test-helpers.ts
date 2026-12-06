// Helpers for reading a pdfmake document definition in tests, without
// rendering it. Not a test file itself.

type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Every piece of text in a content tree, in document order.
export function textsOf(content: unknown): string[] {
  if (typeof content === "string") return [content];
  if (typeof content === "number") return [String(content)];
  if (Array.isArray(content)) return content.flatMap(textsOf);
  if (!isNode(content)) return [];
  const texts: string[] = [];
  for (const key of ["text", "stack", "columns", "ul", "ol"]) {
    if (key in content) texts.push(...textsOf(content[key]));
  }
  if (isNode(content.table)) texts.push(...textsOf(content.table.body));
  return texts;
}

// All the text of one table cell, joined.
export const cellText = (cell: unknown): string => textsOf(cell).join("");

// The bodies of every table in a content tree, as rows of cell text.
export function tablesOf(content: unknown): string[][][] {
  if (Array.isArray(content)) return content.flatMap(tablesOf);
  if (!isNode(content)) return [];
  const tables: string[][][] = [];
  if (isNode(content.table) && Array.isArray(content.table.body)) {
    tables.push(
      content.table.body.map((row: unknown) =>
        Array.isArray(row) ? row.map(cellText) : [],
      ),
    );
  }
  for (const key of ["stack", "columns"]) {
    if (key in content) tables.push(...tablesOf(content[key]));
  }
  return tables;
}

// Every link target in a content tree.
export function linksOf(content: unknown): string[] {
  if (Array.isArray(content)) return content.flatMap(linksOf);
  if (!isNode(content)) return [];
  const links: string[] =
    typeof content.link === "string" ? [content.link] : [];
  for (const key of ["text", "stack", "columns", "ul", "ol"]) {
    if (key in content) links.push(...linksOf(content[key]));
  }
  if (isNode(content.table)) links.push(...linksOf(content.table.body));
  return links;
}

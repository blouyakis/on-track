import type { TDocumentDefinitions } from "pdfmake/interfaces";

// Renders a report in the browser and saves it. pdfmake and its fonts are
// large, so they are imported here, on demand, the first time a report is
// downloaded. This is the only module that loads pdfmake; keep every import
// of it dynamic so it stays out of the page bundles (a test checks this).
export async function downloadPdf(
  definition: TDocumentDefinitions,
  fileName: string,
): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  await pdfMake.createPdf(definition).download(fileName);
}

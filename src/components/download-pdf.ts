import type { TDocumentDefinitions } from "pdfmake/interfaces";
import {
  REPORT_FONT,
  REPORT_FONT_FILES,
  REPORT_TABLE_LAYOUTS,
} from "@/lib/report-document";

// Renders a report in the browser and saves it. pdfmake is large, so it is
// imported here, on demand, the first time a report is downloaded. This is
// the only module that loads pdfmake; keep every import of it dynamic so it
// stays out of the page bundles (a test checks this).
//
// The report font is fetched from this app's own public/fonts the same way,
// on the first download. pdfmake only fetches absolute URLs, so the paths are
// resolved against the page's origin, and it may fetch nothing else.
export async function downloadPdf(
  definition: TDocumentDefinitions,
  fileName: string,
): Promise<void> {
  const { default: pdfMake } = await import("pdfmake/build/pdfmake");
  const { origin } = window.location;
  const url = (path: string): string => new URL(path, origin).href;
  const fontUrls = new Set(Object.values(REPORT_FONT_FILES).map(url));

  pdfMake.setUrlAccessPolicy((requested) => fontUrls.has(requested));
  pdfMake.setFonts({
    [REPORT_FONT]: {
      normal: url(REPORT_FONT_FILES.normal),
      bold: url(REPORT_FONT_FILES.bold),
      italics: url(REPORT_FONT_FILES.italics),
      bolditalics: url(REPORT_FONT_FILES.bolditalics),
    },
  });
  pdfMake.addTableLayouts(REPORT_TABLE_LAYOUTS);
  await pdfMake.createPdf(definition).download(fileName);
}

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { downloadPdf } from "@/components/download-pdf";
import { ReportDownload } from "@/components/report-download";
import {
  buildSummaryReport,
  type ReportEntry,
  type ReportMember,
} from "@/lib/report-document";

// The real module loads pdfmake; the component is tested without it.
vi.mock("@/components/download-pdf", () => ({ downloadPdf: vi.fn() }));
const download = vi.mocked(downloadPdf);
// The real builders, wrapped so one test can make building fail.
vi.mock("@/lib/report-document", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/report-document")>();
  return { ...actual, buildSummaryReport: vi.fn(actual.buildSummaryReport) };
});
const buildSummary = vi.mocked(buildSummaryReport);

beforeEach(() => {
  download.mockReset();
  download.mockResolvedValue(undefined);
});
afterEach(cleanup);

const MEMBERS: ReportMember[] = [
  { userId: "cara-id", email: "cara@example.com", role: "contributor" },
  { userId: "olga-id", email: "olga@example.com", role: "overseer" },
];

const ENTRIES: ReportEntry[] = [
  {
    id: "e1",
    author_id: "cara-id",
    entry_date: "2026-11-10",
    hours: 2,
    type: "work",
    details: "Wrote the summary function",
    link: null,
    attendees: null,
    decisions: null,
    action_items: null,
    created_at: "2026-11-10T12:00:00Z",
  },
];

function renderForm() {
  return render(
    <ReportDownload
      projectName="Capstone"
      members={MEMBERS}
      entries={ENTRIES}
    />,
  );
}

const button = () => screen.getByRole("button", { name: /download pdf/i });
const setDate = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("ReportDownload, the controls", () => {
  test("offers a summary and a detailed report, with summary chosen", () => {
    renderForm();

    expect(
      (screen.getByRole("radio", { name: /summary/i }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(
      (screen.getByRole("radio", { name: /detailed/i }) as HTMLInputElement)
        .checked,
    ).toBe(false);
  });

  test("has exactly one download button", () => {
    renderForm();

    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  test("has an optional start and end date", () => {
    renderForm();

    expect((screen.getByLabelText("Start date") as HTMLInputElement).type).toBe(
      "date",
    );
    expect((screen.getByLabelText("End date") as HTMLInputElement).type).toBe(
      "date",
    );
  });
});

describe("ReportDownload, downloading", () => {
  test("downloads the summary report for all dates when no date is given", async () => {
    renderForm();
    fireEvent.click(button());

    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    const [definition, fileName] = download.mock.calls[0];
    expect(definition.info?.title).toBe("Capstone: summary report");
    expect(fileName).toBe("ontrack-capstone-summary-all-dates.pdf");
  });

  test("downloads the detailed report when it is chosen", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("radio", { name: /detailed/i }));
    fireEvent.click(button());

    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    const [definition, fileName] = download.mock.calls[0];
    expect(definition.info?.title).toBe("Capstone: detailed report");
    expect(fileName).toBe("ontrack-capstone-detailed-all-dates.pdf");
  });

  test("builds the report from the members and entries it was given, in the range", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("radio", { name: /detailed/i }));
    setDate("Start date", "2026-11-01");
    setDate("End date", "2026-11-30");
    fireEvent.click(button());

    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    const [definition, fileName] = download.mock.calls[0];
    const text = JSON.stringify(definition.content);
    expect(text).toContain("cara@example.com");
    expect(text).toContain("Wrote the summary function");
    expect(text).toContain("2026-11-01 to 2026-11-30");
    expect(fileName).toBe(
      "ontrack-capstone-detailed-2026-11-01-to-2026-11-30.pdf",
    );
  });

  test("shows an error and downloads nothing when the start is after the end", async () => {
    renderForm();
    setDate("Start date", "2026-11-30");
    setDate("End date", "2026-11-01");
    fireEvent.click(button());

    expect(
      await screen.findByText(
        "The start date must be on or before the end date.",
      ),
    ).toBeDefined();
    expect(
      screen.getByLabelText("Start date").getAttribute("aria-invalid"),
    ).toBe("true");
    expect(
      screen.getByLabelText("Start date").getAttribute("aria-describedby"),
    ).toBe("report-from-error");
    expect(download).not.toHaveBeenCalled();
  });

  test("clears the error and downloads once the range is fixed", async () => {
    renderForm();
    setDate("Start date", "2026-11-30");
    setDate("End date", "2026-11-01");
    fireEvent.click(button());
    await screen.findByText(
      "The start date must be on or before the end date.",
    );

    setDate("End date", "2026-12-01");
    fireEvent.click(button());

    await waitFor(() => expect(download).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByText("The start date must be on or before the end date."),
    ).toBeNull();
    expect(
      screen.getByLabelText("Start date").getAttribute("aria-invalid"),
    ).toBeNull();
  });

  test("disables the button while the report is being prepared", async () => {
    let finish: () => void = () => {};
    download.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    renderForm();
    fireEvent.click(button());

    const preparing = await screen.findByRole("button", {
      name: /preparing/i,
    });
    expect((preparing as HTMLButtonElement).disabled).toBe(true);

    finish();
    await waitFor(() =>
      expect((button() as HTMLButtonElement).disabled).toBe(false),
    );
  });

  test("says so, without the entries in the log, when the report cannot be created", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    download.mockRejectedValue(new Error("font failed to load"));
    renderForm();
    fireEvent.click(button());

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The report could not be created.",
    );
    expect((button() as HTMLButtonElement).disabled).toBe(false);
    expect(consoleError).toHaveBeenCalledWith(
      "Creating the report failed:",
      "font failed to load",
    );
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(
      "Wrote the summary function",
    );
    consoleError.mockRestore();
  });

  test("says so when building the report fails, and downloads nothing", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    buildSummary.mockImplementationOnce(() => {
      throw new Error("bad entry row");
    });
    renderForm();
    fireEvent.click(button());

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The report could not be created.",
    );
    expect(download).not.toHaveBeenCalled();
    expect((button() as HTMLButtonElement).disabled).toBe(false);
    expect(consoleError).toHaveBeenCalledWith(
      "Creating the report failed:",
      "bad entry row",
    );
    consoleError.mockRestore();
  });
});

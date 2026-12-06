"use client";

import { useState, type FormEvent } from "react";
import { downloadPdf } from "@/components/download-pdf";
import {
  buildDetailedReport,
  buildSummaryReport,
  type ReportEntry,
  type ReportMember,
} from "@/lib/report-document";
import { reportFileName, type ReportKind } from "@/lib/report-file-name";
import {
  parseReportRange,
  type ReportRangeError,
  type ReportRangeField,
} from "@/lib/report-range";

const fieldClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const labelClass = "text-sm font-medium";
const errorClass = "text-sm text-red-700 dark:text-red-400";

const fieldId = (field: ReportRangeField) => `report-${field}`;
const errorId = (field: ReportRangeField) => `report-${field}-error`;

// Today in the viewer's time zone, as YYYY-MM-DD.
const today = (): string => new Date().toLocaleDateString("en-CA");

// One download button for both reports. The data comes from the project page,
// which read it after checking the viewer's membership, so the report holds
// nothing the viewer cannot already see. The PDF is built and rendered here,
// in the browser; there is no report endpoint.
export function ReportDownload({
  projectName,
  members,
  entries,
}: {
  projectName: string;
  // Every member from project_members(); the reports pick the contributors.
  members: readonly ReportMember[];
  // Every entry of the project, not only the ones the log's filters show.
  entries: readonly ReportEntry[];
}) {
  const [errors, setErrors] = useState<ReportRangeError[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const kind: ReportKind =
      form.get("kind") === "detailed" ? "detailed" : "summary";
    const parsed = parseReportRange({
      from: String(form.get("from") ?? ""),
      to: String(form.get("to") ?? ""),
    });

    setErrors(parsed.errors);
    setFailed(false);
    if (parsed.errors.length > 0) return;

    const input = {
      projectName,
      generatedOn: today(),
      range: parsed.range,
      members,
      entries,
    };
    setBusy(true);
    try {
      const definition =
        kind === "summary"
          ? buildSummaryReport(input)
          : buildDetailedReport(input);
      await downloadPdf(
        definition,
        reportFileName(projectName, kind, parsed.range, input.generatedOn),
      );
    } catch (error) {
      // The message only: never the entries in the report.
      console.error(
        "Creating the report failed:",
        error instanceof Error ? error.message : "unknown error",
      );
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const errorFor = (field: ReportRangeField) =>
    errors.find((error) => error.field === field)?.message;

  const dateField = (field: ReportRangeField, label: string) => {
    const message = errorFor(field);
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={fieldId(field)} className={labelClass}>
          {label}
        </label>
        <input
          type="date"
          id={fieldId(field)}
          name={field}
          aria-invalid={message !== undefined || undefined}
          aria-describedby={message ? errorId(field) : undefined}
          className={fieldClass}
        />
        {message && (
          <p id={errorId(field)} className={errorClass}>
            {message}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Download a report"
      className="flex flex-col gap-4"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className={labelClass}>Report</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="kind" value="summary" defaultChecked />
          Summary: totals per contributor
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="kind" value="detailed" />
          Detailed: every entry
        </label>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {dateField("from", "Start date")}
        {dateField("to", "End date")}
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Leave a date empty to include everything on that side.
      </p>

      <div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {busy ? "Preparing…" : "Download PDF"}
        </button>
      </div>

      {failed && (
        <p role="alert" className={errorClass}>
          The report could not be created. Try again.
        </p>
      )}
    </form>
  );
}

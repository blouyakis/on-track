import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import type { EntryFilterError, EntryFilterField } from "@/lib/entry-filters";
import { ENTRY_TYPES, ENTRY_TYPE_LABELS } from "@/lib/entry-types";

export type ContributorOption = { id: string; email: string };

const fieldClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const labelClass = "text-sm font-medium";
const errorClass = "text-sm text-red-700 dark:text-red-400";

const fieldId = (field: EntryFilterField) => `filter-${field}`;
const errorId = (field: EntryFilterField) => `filter-${field}-error`;

// The filters of the project log. The form sends them to the project's page
// as URL parameters, so it needs no state of its own and works before
// JavaScript has loaded. The server checks the values again when it reads
// them; `values` and `errors` are what it made of the last ones sent.
export function EntryFilterForm({
  action,
  contributors,
  values,
  errors,
}: {
  // The path of the project's page.
  action: string;
  contributors: readonly ContributorOption[];
  values: Readonly<Record<EntryFilterField, string>>;
  errors: readonly EntryFilterError[];
}) {
  const errorFor = (field: EntryFilterField) =>
    errors.find((error) => error.field === field)?.message;

  // What every field needs to be tied to its label and to its error.
  const fieldProps = (field: EntryFilterField) => {
    const hasError = errorFor(field) !== undefined;
    return {
      id: fieldId(field),
      name: field,
      defaultValue: values[field],
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? errorId(field) : undefined,
      className: fieldClass,
    };
  };

  const field = (name: EntryFilterField, label: string, control: ReactNode) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId(name)} className={labelClass}>
        {label}
      </label>
      {control}
      {errorFor(name) && (
        <p id={errorId(name)} className={errorClass}>
          {errorFor(name)}
        </p>
      )}
    </div>
  );

  const hasValues = Object.values(values).some((value) => value !== "");

  return (
    // The fields are uncontrolled, so the form is keyed on its values: going
    // from one filtered view to another shows the new filters, not the old.
    <Form
      key={JSON.stringify(values)}
      action={action}
      aria-label="Filter the log"
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {field(
          "contributor",
          "Contributor",
          <select {...fieldProps("contributor")}>
            <option value="">All contributors</option>
            {contributors.map((contributor) => (
              <option key={contributor.id} value={contributor.id}>
                {contributor.email}
              </option>
            ))}
          </select>,
        )}

        {field(
          "type",
          "Type",
          <select {...fieldProps("type")}>
            <option value="">All types</option>
            {ENTRY_TYPES.map((entryType) => (
              <option key={entryType} value={entryType}>
                {ENTRY_TYPE_LABELS[entryType]}
              </option>
            ))}
          </select>,
        )}

        {field("from", "From", <input type="date" {...fieldProps("from")} />)}

        {field("to", "To", <input type="date" {...fieldProps("to")} />)}
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Apply filters
        </button>
        {hasValues && (
          <Link href={action} className="text-sm font-medium underline">
            Clear filters
          </Link>
        )}
      </div>
    </Form>
  );
}

import {
  ENTRY_TYPE_LABELS,
  isEntryType,
  type EntryType,
} from "@/lib/entry-types";

const badgeBase =
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

// One color per type: the PRD keeps all eleven separate, so the badges do
// too. Dark text on a light tint (and the reverse in dark mode) keeps the
// label readable whatever the color.
const TYPE_COLORS: Record<EntryType, string> = {
  work: "bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:ring-violet-800",
  admin:
    "bg-slate-100 text-slate-800 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600",
  meeting:
    "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-800",
  check_in:
    "bg-cyan-50 text-cyan-800 ring-cyan-200 dark:bg-cyan-950 dark:text-cyan-200 dark:ring-cyan-800",
  standup:
    "bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:ring-indigo-800",
  async_update:
    "bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950 dark:text-teal-200 dark:ring-teal-800",
  planning:
    "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800",
  sprint_planning:
    "bg-orange-50 text-orange-800 ring-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:ring-orange-800",
  review:
    "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800",
  retrospective:
    "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-800",
  other:
    "bg-lime-50 text-lime-800 ring-lime-200 dark:bg-lime-950 dark:text-lime-200 dark:ring-lime-800",
};

// A type the app does not know, shown as stored.
const UNKNOWN_COLORS =
  "bg-zinc-100 text-zinc-700 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-600";

/** An entry's type as a small colored pill. */
export function EntryTypeBadge({ type }: { type: string }) {
  return isEntryType(type) ? (
    <span className={`${badgeBase} ${TYPE_COLORS[type]}`}>
      {ENTRY_TYPE_LABELS[type]}
    </span>
  ) : (
    <span className={`${badgeBase} ${UNKNOWN_COLORS}`}>{type}</span>
  );
}

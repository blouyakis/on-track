// The Tailwind classes the app's components share, so a field, a button or
// an error looks the same on every page (#43). Plain strings: compose them
// with a template literal where a component needs one more class.

// Text
export const labelClass = "text-sm font-medium";
export const mutedClass = "text-sm text-zinc-600 dark:text-zinc-400";
export const hintClass = mutedClass;
export const errorClass = "text-sm text-red-700 dark:text-red-400";

// Fields
export const fieldClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
// A narrow field inside a table cell, such as planned hours.
export const fieldCompactClass =
  "w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right text-sm text-zinc-900 tabular-nums focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

// Buttons
const buttonBase =
  "rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";
// The logo's purple (#7C3AED is Tailwind's violet-600). White text on it
// is 5.7:1, so it stays violet-600 in dark mode too.
const primaryColors = "bg-violet-600 text-white shadow-xs hover:bg-violet-700";
const secondaryColors =
  "border border-zinc-300 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";
export const buttonPrimaryClass = `${buttonBase} ${primaryColors} px-4 py-2`;
export const buttonSecondaryClass = `${buttonBase} ${secondaryColors} px-4 py-2`;
// The smaller buttons beside an entry, a member or the invite code.
export const buttonSmallClass = `${buttonBase} ${secondaryColors} px-3 py-1.5`;
export const buttonPrimarySmallClass = `${buttonBase} ${primaryColors} px-3 py-1.5`;
export const buttonDangerSmallClass = `${buttonBase} bg-red-700 px-3 py-1.5 text-white hover:bg-red-800`;

// A bordered box inside a section, such as a confirmation step.
export const panelClass =
  "flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950";

export const linkClass =
  "text-sm font-medium text-violet-700 underline decoration-violet-300 underline-offset-2 hover:decoration-violet-700 dark:text-violet-300 dark:decoration-violet-700 dark:hover:decoration-violet-300";

// A white card with a light border: one per section of a page.
export const cardClass =
  "flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900";
// A section heading inside a card.
export const cardTitleClass = "text-lg font-semibold";

// Nothing to show yet: a dashed box, so it reads as a placeholder.
export const emptyStateClass =
  "rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400";
// Something could not be loaded.
export const errorNoticeClass =
  "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200";

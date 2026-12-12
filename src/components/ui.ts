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
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
// A narrow field inside a table cell, such as planned hours.
export const fieldCompactClass =
  "w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

// Buttons
const buttonBase = "rounded-md text-sm font-medium disabled:opacity-60";
export const buttonPrimaryClass = `${buttonBase} bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900`;
export const buttonSecondaryClass = `${buttonBase} border border-zinc-300 px-4 py-2 dark:border-zinc-700`;
// The smaller buttons beside an entry, a member or the invite code.
export const buttonSmallClass = `${buttonBase} border border-zinc-300 px-3 py-1.5 dark:border-zinc-700`;
export const buttonPrimarySmallClass = `${buttonBase} bg-zinc-900 px-3 py-1.5 text-white dark:bg-zinc-100 dark:text-zinc-900`;
export const buttonDangerSmallClass = `${buttonBase} bg-red-700 px-3 py-1.5 text-white`;

// A bordered box inside a section, such as a confirmation step.
export const panelClass =
  "flex flex-col gap-2 rounded-md border border-zinc-300 p-3 dark:border-zinc-700";

export const linkClass = "text-sm font-medium underline";

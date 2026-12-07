import type { SummaryMember } from "./contribution-summary";

// One row of project_members(): who is on the project.
export type ProjectMemberRow = {
  user_id: string;
  email: string;
  role: string;
  // True for a contributor the overseer removed (#81).
  removed?: boolean;
};

// One row of memberships, read for its planned hours. numeric columns can
// reach the app as text, so a string is accepted and converted.
export type PlannedHoursRow = {
  user_id: string;
  planned_hours: number | string | null;
};

export type ContributorMember = SummaryMember & {
  email: string;
  // Present, and true, only for a removed contributor.
  removed?: true;
};

function toHours(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const hours = typeof value === "number" ? value : Number(value);
  return Number.isFinite(hours) ? hours : null;
}

/**
 * The contributors to pass to summarizeContributions: every contributor
 * membership of the project, in the members' order, with the planned hours
 * read from memberships (null when unset). The overseer is left out.
 *
 * Every contributor membership is kept, so a removed contributor stays in
 * the list, marked as removed, and their entries and plan still count.
 */
export function toSummaryMembers(
  members: readonly ProjectMemberRow[],
  planned: readonly PlannedHoursRow[],
): ContributorMember[] {
  const plannedByUser = new Map(
    planned.map((row) => [row.user_id, row.planned_hours]),
  );
  return members
    .filter((member) => member.role === "contributor")
    .map((member) => ({
      userId: member.user_id,
      email: member.email,
      plannedHours: toHours(plannedByUser.get(member.user_id)),
      ...(member.removed === true ? { removed: true as const } : {}),
    }));
}

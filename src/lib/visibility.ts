export type Role = "contributor" | "overseer";

export type Membership = {
  userId: string;
  projectId: string;
  role: Role;
  // Set when the overseer removed this contributor (#81). A removed
  // membership is treated as no membership at all.
  removed?: boolean;
};

export type Entry = {
  id: string;
  projectId: string;
  authorId: string;
};

export type Project = {
  id: string;
  name: string;
};

// The user's role in the project, or null when they are not a member or
// were removed from it. Assumes at most one membership per user and
// project, which the database enforces with the memberships primary key
// (project_id, user_id).
function roleIn(
  userId: string,
  projectId: string,
  memberships: Membership[],
): Role | null {
  const membership = memberships.find(
    (m) => m.userId === userId && m.projectId === projectId,
  );
  if (membership === undefined || membership.removed === true) return null;
  return membership.role;
}

export function canReadProject(
  userId: string,
  projectId: string,
  memberships: Membership[],
): boolean {
  return roleIn(userId, projectId, memberships) !== null;
}

// Sharing the invite code is the overseer's job, so only they see it.
export function canSeeInviteCode(
  userId: string,
  projectId: string,
  memberships: Membership[],
): boolean {
  return roleIn(userId, projectId, memberships) === "overseer";
}

// The per-contributor summary (planned and logged hours) is the overseer's
// view, so only they can open the dashboard.
export function canViewSummary(
  userId: string,
  projectId: string,
  memberships: Membership[],
): boolean {
  return roleIn(userId, projectId, memberships) === "overseer";
}

// The overseer sets planned hours, and only for the project's contributors:
// the overseer logs no entries, so has no plan of their own. `memberships`
// must include the target's membership, looked up on the server.
export function canSetPlannedHours(
  userId: string,
  projectId: string,
  targetUserId: string,
  memberships: Membership[],
): boolean {
  return (
    roleIn(userId, projectId, memberships) === "overseer" &&
    roleIn(targetUserId, projectId, memberships) === "contributor"
  );
}

// Replacing the invite code and removing a member are the overseer's.
export function canManageMembers(
  userId: string,
  projectId: string,
  memberships: Membership[],
): boolean {
  return roleIn(userId, projectId, memberships) === "overseer";
}

// The overseer can remove a current contributor, but not themselves: the
// overseer's own membership has the overseer role. `memberships` must
// include the target's membership, looked up on the server.
export function canRemoveMember(
  userId: string,
  projectId: string,
  targetUserId: string,
  memberships: Membership[],
): boolean {
  return (
    userId !== targetUserId &&
    canManageMembers(userId, projectId, memberships) &&
    roleIn(targetUserId, projectId, memberships) === "contributor"
  );
}

export function canModifyEntry(
  userId: string,
  entry: Entry,
  memberships: Membership[],
): boolean {
  return (
    entry.authorId === userId &&
    roleIn(userId, entry.projectId, memberships) === "contributor"
  );
}

// Generic so callers keep their full row type (date, hours, type, ...).
export function visibleEntries<E extends Entry>(
  userId: string,
  projectId: string,
  entries: E[],
  memberships: Membership[],
): E[] {
  if (!canReadProject(userId, projectId, memberships)) return [];
  return entries.filter((e) => e.projectId === projectId);
}

// Returns the caller's object as is, so any extra fields pass through to
// members. Strip private fields (such as an invite code) before calling.
export function visibleProject<P extends Project>(
  userId: string,
  project: P,
  memberships: Membership[],
): P | null {
  return canReadProject(userId, project.id, memberships) ? project : null;
}

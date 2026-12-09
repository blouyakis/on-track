// Property-based tests for "Visibility" in docs/PRD.md (#46). For any set of
// memberships, a user with no membership in the project, or whose
// membership was removed (#81), gets false from every read and write check
// and no data from the project.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  canManageMembers,
  canModifyEntry,
  canReadProject,
  canRemoveMember,
  canSeeInviteCode,
  canSetPlannedHours,
  canViewSummary,
  visibleEntries,
  visibleProject,
  type Entry,
  type Membership,
  type Role,
} from "@/lib/visibility";

const ME = "me";
const PROJECT = "p1";

const userId = fc.constantFrom(ME, "u2", "u3", "u4");
const projectId = fc.constantFrom(PROJECT, "p2", "p3");
const role = fc.constantFrom<Role>("contributor", "overseer");

const membership: fc.Arbitrary<Membership> = fc.record(
  { userId, projectId, role, removed: fc.boolean() },
  { requiredKeys: ["userId", "projectId", "role"] },
);

// Any memberships, at most one per user and project (the primary key), in
// which ME has no current membership in PROJECT: either none at all, or one
// the overseer removed. ME may still belong to other projects.
const outsiderMemberships = fc
  .tuple(
    fc.uniqueArray(membership, {
      selector: (m) => `${m.userId}/${m.projectId}`,
      maxLength: 12,
    }),
    fc.option(role, { nil: null }),
  )
  .map(([memberships, removedRole]) => {
    const others = memberships.filter(
      (m) => !(m.userId === ME && m.projectId === PROJECT),
    );
    if (removedRole === null) return others;
    const removed: Membership = {
      userId: ME,
      projectId: PROJECT,
      role: removedRole,
      removed: true,
    };
    return [...others, removed];
  });

const entry: fc.Arbitrary<Entry> = fc.record({
  id: fc.uuid(),
  projectId,
  authorId: userId,
});

describe("visibility properties for a user with no current membership", () => {
  test("every read and write check on the project returns false", () => {
    fc.assert(
      fc.property(outsiderMemberships, userId, (memberships, target) => {
        expect(canReadProject(ME, PROJECT, memberships)).toBe(false);
        expect(canSeeInviteCode(ME, PROJECT, memberships)).toBe(false);
        expect(canViewSummary(ME, PROJECT, memberships)).toBe(false);
        expect(canManageMembers(ME, PROJECT, memberships)).toBe(false);
        expect(canSetPlannedHours(ME, PROJECT, target, memberships)).toBe(
          false,
        );
        expect(canRemoveMember(ME, PROJECT, target, memberships)).toBe(false);
      }),
    );
  });

  test("they cannot edit or delete any entry in the project, even their own", () => {
    fc.assert(
      fc.property(outsiderMemberships, userId, (memberships, authorId) => {
        const e: Entry = { id: "e1", projectId: PROJECT, authorId };
        expect(canModifyEntry(ME, e, memberships)).toBe(false);
      }),
    );
  });

  test("they see no entries and not the project, including its name", () => {
    fc.assert(
      fc.property(
        outsiderMemberships,
        fc.array(entry, { maxLength: 20 }),
        fc.string(),
        (memberships, entries, name) => {
          expect(visibleEntries(ME, PROJECT, entries, memberships)).toEqual([]);
          expect(
            visibleProject(ME, { id: PROJECT, name }, memberships),
          ).toBeNull();
        },
      ),
    );
  });
});

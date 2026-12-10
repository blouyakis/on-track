// Property-based tests for "Visibility" in docs/PRD.md (#46). For any set of
// memberships, a user with no membership in the project, or whose
// membership was removed (#81), gets false from every read and write check
// and no data from the project. For members: only an entry's author, as a
// current contributor, can modify it; the overseer reads every entry but
// modifies none and cannot remove themselves; and visibleEntries never
// returns another project's entry.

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

// Any memberships, at most one per user and project.
const anyMemberships = fc.uniqueArray(membership, {
  selector: (m) => `${m.userId}/${m.projectId}`,
  maxLength: 12,
});

// Any memberships, at most one per user and project, in which ME has a
// current membership in PROJECT with the given role. Other users may hold
// any role, removed or not, in any project, and ME may belong elsewhere.
function membershipsWhereIAm(myRole: Role): fc.Arbitrary<Membership[]> {
  return anyMemberships.map((memberships) => [
    ...memberships.filter((m) => !(m.userId === ME && m.projectId === PROJECT)),
    { userId: ME, projectId: PROJECT, role: myRole },
  ]);
}

describe("visibility properties for members of the project", () => {
  test("a contributor can modify an entry in the project exactly when they authored it", () => {
    fc.assert(
      fc.property(
        membershipsWhereIAm("contributor"),
        userId,
        (memberships, authorId) => {
          const e: Entry = { id: "e1", projectId: PROJECT, authorId };
          expect(canModifyEntry(ME, e, memberships)).toBe(authorId === ME);
        },
      ),
    );
  });

  test("nobody can modify an entry they did not author, whatever their memberships", () => {
    fc.assert(
      fc.property(anyMemberships, userId, entry, (memberships, user, e) => {
        fc.pre(e.authorId !== user);
        expect(canModifyEntry(user, e, memberships)).toBe(false);
      }),
    );
  });

  test("an overseer reads every entry in their project but can modify none of them", () => {
    fc.assert(
      fc.property(
        membershipsWhereIAm("overseer"),
        fc.array(entry, { maxLength: 20 }),
        (memberships, entries) => {
          expect(canReadProject(ME, PROJECT, memberships)).toBe(true);
          expect(visibleEntries(ME, PROJECT, entries, memberships)).toEqual(
            entries.filter((e) => e.projectId === PROJECT),
          );
          for (const e of entries.filter((x) => x.projectId === PROJECT)) {
            expect(canModifyEntry(ME, e, memberships)).toBe(false);
          }
        },
      ),
    );
  });

  test("an overseer can never remove themselves", () => {
    fc.assert(
      fc.property(
        fc.oneof(membershipsWhereIAm("overseer"), anyMemberships),
        (memberships) => {
          expect(canRemoveMember(ME, PROJECT, ME, memberships)).toBe(false);
        },
      ),
    );
  });

  test("visibleEntries never returns an entry from another project", () => {
    fc.assert(
      fc.property(
        anyMemberships,
        userId,
        projectId,
        fc.array(entry, { maxLength: 20 }),
        (memberships, user, project, entries) => {
          for (const e of visibleEntries(user, project, entries, memberships)) {
            expect(e.projectId).toBe(project);
          }
        },
      ),
    );
  });
});

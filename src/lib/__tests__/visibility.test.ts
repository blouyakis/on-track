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
  type Project,
} from "@/lib/visibility";

const memberships: Membership[] = [
  { userId: "alice", projectId: "p1", role: "contributor" },
  { userId: "olivia", projectId: "p1", role: "overseer" },
  { userId: "bob", projectId: "p2", role: "contributor" },
];

describe("canReadProject", () => {
  test("a contributor of the project can read it", () => {
    expect(canReadProject("alice", "p1", memberships)).toBe(true);
  });

  test("the overseer of the project can read it", () => {
    expect(canReadProject("olivia", "p1", memberships)).toBe(true);
  });

  test("a member of a different project cannot read it", () => {
    expect(canReadProject("bob", "p1", memberships)).toBe(false);
  });

  test("a user with no memberships cannot read it", () => {
    expect(canReadProject("stranger", "p1", memberships)).toBe(false);
  });
});

describe("canModifyEntry", () => {
  const contributors: Membership[] = [
    ...memberships,
    { userId: "carol", projectId: "p1", role: "contributor" },
  ];
  const aliceEntry: Entry = { id: "e1", projectId: "p1", authorId: "alice" };

  test("a contributor can edit or delete an entry they created", () => {
    expect(canModifyEntry("alice", aliceEntry, contributors)).toBe(true);
  });

  test("a contributor cannot edit or delete a teammate's entry", () => {
    expect(canModifyEntry("carol", aliceEntry, contributors)).toBe(false);
  });

  test("an author who is no longer a member cannot edit or delete their entry", () => {
    const withoutAlice = contributors.filter((m) => m.userId !== "alice");
    expect(canModifyEntry("alice", aliceEntry, withoutAlice)).toBe(false);
  });

  test("an author cannot edit or delete an entry in a project they are not a member of", () => {
    const otherProjectEntry: Entry = {
      id: "e2",
      projectId: "p2",
      authorId: "alice",
    };
    expect(canModifyEntry("alice", otherProjectEntry, contributors)).toBe(
      false,
    );
  });
});

describe("overseer access", () => {
  const entries: Entry[] = [
    { id: "e1", projectId: "p1", authorId: "alice" },
    { id: "e2", projectId: "p1", authorId: "alice" },
    { id: "e3", projectId: "p2", authorId: "bob" },
  ];

  test("the overseer can read every entry in their project, and only that project", () => {
    expect(visibleEntries("olivia", "p1", entries, memberships)).toEqual([
      entries[0],
      entries[1],
    ]);
  });

  test("the overseer cannot edit or delete a contributor's entry", () => {
    expect(canModifyEntry("olivia", entries[0], memberships)).toBe(false);
  });

  test("the overseer cannot edit or delete an entry even when listed as its author", () => {
    const overseerEntry: Entry = {
      id: "e4",
      projectId: "p1",
      authorId: "olivia",
    };
    expect(canModifyEntry("olivia", overseerEntry, memberships)).toBe(false);
  });
});

describe("non-member access", () => {
  const project: Project = { id: "p1", name: "Secret project" };
  const entries: Entry[] = [
    { id: "e1", projectId: "p1", authorId: "alice" },
    { id: "e3", projectId: "p2", authorId: "bob" },
  ];

  test("a member gets the project, including its name", () => {
    expect(visibleProject("alice", project, memberships)).toEqual(project);
  });

  test("a user with no memberships does not get the project or its name", () => {
    expect(visibleProject("stranger", project, memberships)).toBeNull();
  });

  test("a member of another project does not get the project or its name", () => {
    expect(visibleProject("bob", project, memberships)).toBeNull();
  });

  test("a user with no memberships gets no entries from the project", () => {
    expect(visibleEntries("stranger", "p1", entries, memberships)).toEqual([]);
  });

  test("a member of another project gets no entries from the project", () => {
    expect(visibleEntries("bob", "p1", entries, memberships)).toEqual([]);
  });
});

describe("contributor and cross-project access", () => {
  const team: Membership[] = [
    ...memberships,
    { userId: "carol", projectId: "p1", role: "contributor" },
  ];
  const entries: Entry[] = [
    { id: "e1", projectId: "p1", authorId: "alice" },
    { id: "e2", projectId: "p1", authorId: "carol" },
    { id: "e3", projectId: "p2", authorId: "bob" },
  ];

  test("a contributor can read every entry in their project, including teammates'", () => {
    expect(visibleEntries("alice", "p1", entries, team)).toEqual([
      entries[0],
      entries[1],
    ]);
  });

  test("an overseer gets no entries from a project they don't oversee", () => {
    expect(visibleEntries("olivia", "p2", entries, team)).toEqual([]);
  });

  test("an overseer cannot edit or delete an entry in a project they don't oversee", () => {
    expect(canModifyEntry("olivia", entries[2], team)).toBe(false);
  });
});

describe("a user with different roles in different projects", () => {
  const dualRole: Membership[] = [
    { userId: "dana", projectId: "p1", role: "contributor" },
    { userId: "dana", projectId: "p2", role: "overseer" },
  ];

  test("can edit their entry where they are a contributor, but not where they are the overseer", () => {
    const p1Entry: Entry = { id: "e1", projectId: "p1", authorId: "dana" };
    const p2Entry: Entry = { id: "e2", projectId: "p2", authorId: "dana" };
    expect(canModifyEntry("dana", p1Entry, dualRole)).toBe(true);
    expect(canModifyEntry("dana", p2Entry, dualRole)).toBe(false);
  });

  test("can see the invite code where they are the overseer, but not where they are a contributor", () => {
    expect(canSeeInviteCode("dana", "p2", dualRole)).toBe(true);
    expect(canSeeInviteCode("dana", "p1", dualRole)).toBe(false);
  });
});

// Sharing the invite code is the overseer's job (PRD, Roles).
describe("canSeeInviteCode", () => {
  test("the overseer of the project can see its invite code", () => {
    expect(canSeeInviteCode("olivia", "p1", memberships)).toBe(true);
  });

  test("a contributor of the project cannot see its invite code", () => {
    expect(canSeeInviteCode("alice", "p1", memberships)).toBe(false);
  });

  test("the overseer of a different project cannot see it", () => {
    const otherOverseer: Membership[] = [
      ...memberships,
      { userId: "oscar", projectId: "p2", role: "overseer" },
    ];

    expect(canSeeInviteCode("oscar", "p1", otherOverseer)).toBe(false);
  });

  test("a user with no memberships cannot see it", () => {
    expect(canSeeInviteCode("stranger", "p1", memberships)).toBe(false);
  });
});

// The per-contributor summary is the overseer's view (PRD, Overseer dashboard).
describe("canViewSummary", () => {
  test("the overseer of the project can view its summary", () => {
    expect(canViewSummary("olivia", "p1", memberships)).toBe(true);
  });

  test("a contributor of the project cannot view its summary", () => {
    expect(canViewSummary("alice", "p1", memberships)).toBe(false);
  });

  test("the overseer of a different project cannot view it", () => {
    const otherOverseer: Membership[] = [
      ...memberships,
      { userId: "oscar", projectId: "p2", role: "overseer" },
    ];

    expect(canViewSummary("oscar", "p1", otherOverseer)).toBe(false);
  });

  test("a user with no memberships cannot view it", () => {
    expect(canViewSummary("stranger", "p1", memberships)).toBe(false);
  });
});

// Only the overseer sets planned hours (PRD, Roles), and only for the
// project's contributors: the overseer logs no entries, so has no plan.
describe("canSetPlannedHours", () => {
  test("the overseer can set a contributor's planned hours", () => {
    expect(canSetPlannedHours("olivia", "p1", "alice", memberships)).toBe(true);
  });

  test("the overseer cannot set planned hours for themselves", () => {
    expect(canSetPlannedHours("olivia", "p1", "olivia", memberships)).toBe(
      false,
    );
  });

  test("a contributor cannot set planned hours, not even their own", () => {
    const team: Membership[] = [
      ...memberships,
      { userId: "carol", projectId: "p1", role: "contributor" },
    ];

    expect(canSetPlannedHours("alice", "p1", "carol", team)).toBe(false);
    expect(canSetPlannedHours("alice", "p1", "alice", team)).toBe(false);
  });

  test("the overseer cannot set planned hours for someone not in the project", () => {
    expect(canSetPlannedHours("olivia", "p1", "bob", memberships)).toBe(false);
    expect(canSetPlannedHours("olivia", "p1", "stranger", memberships)).toBe(
      false,
    );
  });

  test("the overseer of a different project cannot set them", () => {
    const otherOverseer: Membership[] = [
      ...memberships,
      { userId: "oscar", projectId: "p2", role: "overseer" },
    ];

    expect(canSetPlannedHours("oscar", "p1", "alice", otherOverseer)).toBe(
      false,
    );
  });

  test("a user with no memberships cannot set them", () => {
    expect(canSetPlannedHours("stranger", "p1", "alice", memberships)).toBe(
      false,
    );
  });
});

// #81: the overseer can replace the invite code and remove a contributor.
// A removed contributor keeps their membership row, marked as removed, and
// is treated as having no membership at all.
const withRemoved: Membership[] = [
  ...memberships,
  { userId: "rita", projectId: "p1", role: "contributor", removed: true },
];

describe("a removed contributor", () => {
  test("cannot read the project", () => {
    expect(canReadProject("rita", "p1", withRemoved)).toBe(false);
  });

  test("gets no entries from it", () => {
    const entries: Entry[] = [{ id: "e1", projectId: "p1", authorId: "rita" }];

    expect(visibleEntries("rita", "p1", entries, withRemoved)).toEqual([]);
  });

  test("gets no project, not even its name", () => {
    const project: Project = { id: "p1", name: "Capstone" };

    expect(visibleProject("rita", project, withRemoved)).toBeNull();
  });

  test("cannot edit or delete an entry they created", () => {
    const entry: Entry = { id: "e1", projectId: "p1", authorId: "rita" };

    expect(canModifyEntry("rita", entry, withRemoved)).toBe(false);
  });

  test("their planned hours cannot be changed while they are removed", () => {
    expect(canSetPlannedHours("olivia", "p1", "rita", withRemoved)).toBe(false);
  });

  test("a removed flag set to false is an ordinary membership", () => {
    const team: Membership[] = [
      { userId: "alice", projectId: "p1", role: "contributor", removed: false },
    ];

    expect(canReadProject("alice", "p1", team)).toBe(true);
  });
});

// Only the overseer of a project can replace its invite code or remove a
// member (PRD, Visibility).
describe("canManageMembers", () => {
  test("the overseer of the project can", () => {
    expect(canManageMembers("olivia", "p1", memberships)).toBe(true);
  });

  test("a contributor of the project cannot", () => {
    expect(canManageMembers("alice", "p1", memberships)).toBe(false);
  });

  test("a member of a different project cannot", () => {
    expect(canManageMembers("bob", "p1", memberships)).toBe(false);
  });

  test("the overseer of a different project cannot", () => {
    const otherOverseer: Membership[] = [
      ...memberships,
      { userId: "oscar", projectId: "p2", role: "overseer" },
    ];

    expect(canManageMembers("oscar", "p1", otherOverseer)).toBe(false);
  });

  test("a user with no memberships cannot", () => {
    expect(canManageMembers("stranger", "p1", memberships)).toBe(false);
  });
});

// The overseer can remove a Contributor, but not themselves.
describe("canRemoveMember", () => {
  test("the overseer can remove a contributor", () => {
    expect(canRemoveMember("olivia", "p1", "alice", memberships)).toBe(true);
  });

  test("the overseer cannot remove themselves", () => {
    expect(canRemoveMember("olivia", "p1", "olivia", memberships)).toBe(false);
  });

  test("a contributor cannot remove anyone, not even themselves", () => {
    const team: Membership[] = [
      ...memberships,
      { userId: "carol", projectId: "p1", role: "contributor" },
    ];

    expect(canRemoveMember("alice", "p1", "carol", team)).toBe(false);
    expect(canRemoveMember("alice", "p1", "alice", team)).toBe(false);
    expect(canRemoveMember("alice", "p1", "olivia", team)).toBe(false);
  });

  test("a contributor who is already removed cannot be removed again", () => {
    expect(canRemoveMember("olivia", "p1", "rita", withRemoved)).toBe(false);
  });

  test("someone not in the project cannot be removed from it", () => {
    expect(canRemoveMember("olivia", "p1", "bob", memberships)).toBe(false);
    expect(canRemoveMember("olivia", "p1", "stranger", memberships)).toBe(
      false,
    );
  });

  test("the overseer of a different project cannot remove anyone", () => {
    const otherOverseer: Membership[] = [
      ...memberships,
      { userId: "oscar", projectId: "p2", role: "overseer" },
    ];

    expect(canRemoveMember("oscar", "p1", "alice", otherOverseer)).toBe(false);
  });

  test("a user with no memberships cannot remove anyone", () => {
    expect(canRemoveMember("stranger", "p1", "alice", memberships)).toBe(false);
  });
});

import { describe, expect, test } from "vitest";
import {
  DAILY_DIGEST_LIMIT,
  MAX_DETAILS_CHARS,
  MAX_DIGEST_ENTRIES,
  MAX_MEETING_FIELD_CHARS,
  buildDigestInput,
  digestNotice,
  randomAlias,
  recentWindow,
  restoreMemberNames,
  type DigestSourceEntry,
} from "@/lib/project-digest";

// Rows as project_members() returns them, ordered by email.
const members = [
  { user_id: "cara", email: "cara@example.com", role: "contributor" },
  {
    user_id: "carl",
    email: "carl@example.com",
    role: "contributor",
    removed: true,
  },
  { user_id: "olivia", email: "olivia@example.com", role: "overseer" },
];

const planned = [
  { user_id: "cara", planned_hours: 10 },
  { user_id: "carl", planned_hours: "8.5" },
];

const TODAY = "2026-12-09";

// Fixed aliases, in member order, so the tests can name them. The server
// passes nothing and gets random ones (randomAlias). Past the three, each
// call gives a new alias, so a longer member list cannot loop forever.
const A1 = "M-AAAAAA";
const A2 = "M-BBBBBB";
const A3 = "M-CCCCCC";
function fixedAliases(): () => string {
  const queue = [A1, A2, A3];
  let extra = 0;
  return () => queue.shift() ?? `M-EXTRA${(extra += 1)}`;
}

type HoursRow = { author_id: string; hours: number };

function build(
  args: Omit<
    Parameters<typeof buildDigestInput>[0],
    "newAlias" | "hoursEntries"
  > & { hoursEntries?: HoursRow[] },
): ReturnType<typeof buildDigestInput> {
  return buildDigestInput({
    newAlias: fixedAliases(),
    hoursEntries: [],
    ...args,
  });
}

let created = 0;
function entry(overrides: Partial<DigestSourceEntry> = {}): DigestSourceEntry {
  created += 1;
  return {
    author_id: "cara",
    entry_date: TODAY,
    hours: 1,
    type: "work",
    details: "Wrote the digest tests.",
    attendees: null,
    decisions: null,
    action_items: null,
    created_at: new Date(Date.UTC(2026, 11, 1, 0, 0, created)).toISOString(),
    ...overrides,
  };
}

describe("the daily limit", () => {
  test("is 2 digests per member per project per day", () => {
    expect(DAILY_DIGEST_LIMIT).toBe(2);
  });
});

describe("recentWindow", () => {
  // PRD: recent entries are those dated today or in the 6 days before.
  test("is today and the 6 days before it", () => {
    expect(recentWindow("2026-12-09")).toEqual({
      from: "2026-12-03",
      to: "2026-12-09",
    });
  });

  test("crosses month and year boundaries", () => {
    expect(recentWindow("2027-01-02")).toEqual({
      from: "2026-12-27",
      to: "2027-01-02",
    });
  });

  test("counts 29 February in a leap year", () => {
    expect(recentWindow("2028-03-03")).toEqual({
      from: "2028-02-26",
      to: "2028-03-03",
    });
  });
});

describe("buildDigestInput: which entries are described", () => {
  test("keeps entries dated today through 6 days ago, and drops older and later ones", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({ entry_date: "2026-12-02", details: "eight days" }),
        entry({ entry_date: "2026-12-03", details: "six days" }),
        entry({ entry_date: "2026-12-09", details: "today" }),
        entry({ entry_date: "2026-12-10", details: "tomorrow" }),
      ],
    });

    expect(input.entries.map((e) => e.details)).toEqual(["today", "six days"]);
    expect(input.recentCount).toBe(2);
  });

  test("lists recent entries newest first", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({ entry_date: "2026-12-05", details: "older" }),
        entry({ entry_date: "2026-12-08", details: "newer" }),
      ],
    });

    expect(input.entries.map((e) => e.details)).toEqual(["newer", "older"]);
  });

  test("has no entries when nothing is recent", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ entry_date: "2026-11-01" })],
    });

    expect(input.entries).toEqual([]);
    expect(input.recentCount).toBe(0);
  });

  // The agent does not open links, so it is never given them, even when a
  // row read from the database still has its link.
  test("never passes an entry's link", () => {
    const row = { ...entry(), link: "https://example.com/secret" };
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [row],
    });

    expect(JSON.stringify(input)).not.toContain("example.com/secret");
  });

  test("passes the meeting fields of a meeting-style entry", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({
          type: "meeting",
          attendees: "Cara, Carl",
          decisions: "Ship Friday",
          action_items: "Cara writes the README",
        }),
      ],
    });

    expect(input.entries[0]).toMatchObject({
      type: "Meeting",
      attendees: "Cara, Carl",
      decisions: "Ship Friday",
      actionItems: "Cara writes the README",
    });
  });
});

describe("buildDigestInput: members are named by alias", () => {
  test("gives each member an alias and never passes an email address", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ author_id: "cara" }), entry({ author_id: "olivia" })],
    });

    expect(JSON.stringify(input.entries)).not.toContain("@");
    expect(JSON.stringify(input.hours)).not.toContain("@");
    expect(input.entries.map((e) => e.author)).toEqual([A3, A1]);
  });

  // PRD: entries from removed members are included, marked as removed.
  test("includes a removed member's entries, marked as from a removed member", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ author_id: "carl" })],
    });

    expect(input.entries).toHaveLength(1);
    expect(input.entries[0].authorRemoved).toBe(true);
  });

  test("keeps the alias-to-name map out of what the model gets, for putting names back", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [],
    });

    expect(input.names).toEqual([
      { alias: A1, label: "cara@example.com" },
      { alias: A2, label: "carl@example.com (removed)" },
      { alias: A3, label: "olivia@example.com" },
    ]);
  });

  // #137: an alias nobody can guess or type by accident, so a "Member 1"
  // typed into an entry is never taken for a member.
  test("gives each member a different random alias by default", () => {
    const input = buildDigestInput({
      members,
      planned,
      today: TODAY,
      entries: [],
      hoursEntries: [],
    });

    const aliases = input.names.map((n) => n.alias);
    expect(new Set(aliases).size).toBe(members.length);
    for (const alias of aliases) {
      expect(alias).toMatch(/^M-[A-HJKMNP-Z2-9]{6}$/);
    }
  });

  test("draws again when a random alias repeats", () => {
    const queue = [A1, A1, A2, A3];
    let extra = 0;
    const input = buildDigestInput({
      members,
      planned,
      today: TODAY,
      entries: [],
      hoursEntries: [],
      newAlias: () => queue.shift() ?? `M-EXTRA${(extra += 1)}`,
    });

    expect(input.names.map((n) => n.alias)).toEqual([A1, A2, A3]);
  });
});

describe("randomAlias", () => {
  test("is M- and 6 letters or digits that are hard to confuse", () => {
    for (let i = 0; i < 50; i++) {
      expect(randomAlias()).toMatch(/^M-[A-HJKMNP-Z2-9]{6}$/);
    }
  });
});

describe("buildDigestInput: the hours comparison", () => {
  // PRD: all-time logged hours against planned hours, the same numbers as
  // the overseer dashboard. The 7-day window does not apply.
  test("compares all-time logged hours with planned hours, not just the recent ones", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ author_id: "cara", entry_date: TODAY, hours: 2.5 })],
      hoursEntries: [
        { author_id: "cara", hours: 3 },
        { author_id: "cara", hours: 2.5 },
      ],
    });

    expect(input.hours[0]).toEqual({
      member: A1,
      removed: false,
      plannedHours: 10,
      loggedHours: 5.5,
      plannedMinusLogged: 4.5,
    });
  });

  // Barbara's review on #126: removed contributors' hours are compared too,
  // marked as removed, the same as the dashboard's toSummaryMembers.
  test("compares a removed contributor's hours too, marked as removed", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [],
      hoursEntries: [{ author_id: "carl", hours: 4 }],
    });

    expect(input.hours).toContainEqual({
      member: A2,
      removed: true,
      plannedHours: 8.5,
      loggedHours: 4,
      plannedMinusLogged: 4.5,
    });
  });

  // #137: the entry text is read only for the 7-day window, and the hours
  // from a separate all-time read of author and hours. The recent entries
  // are not counted again.
  test("takes the logged hours from the all-time hours rows only", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ author_id: "cara", hours: 2 })],
      hoursEntries: [
        { author_id: "cara", hours: 2 },
        { author_id: "cara", hours: 1.25 },
        { author_id: "carl", hours: 0.5 },
      ],
    });

    expect(input.hours.map((h) => h.loggedHours)).toEqual([3.25, 0.5]);
  });

  // Code review on #140: a user listed twice gets one hours row, so the
  // removed mark must follow the user, not the row's position.
  test("marks the right contributor as removed when a member is listed twice", () => {
    const input = build({
      members: [members[0], members[0], members[1]],
      planned,
      today: TODAY,
      entries: [],
      hoursEntries: [{ author_id: "carl", hours: 4 }],
    });

    expect(input.hours).toEqual([
      expect.objectContaining({ member: A1, removed: false }),
      expect.objectContaining({ member: A2, removed: true, loggedHours: 4 }),
    ]);
  });

  test("leaves the overseer out of the comparison, like the dashboard", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [],
    });

    expect(input.hours.map((h) => h.member)).toEqual([A1, A2]);
  });

  test("reports no difference when planned hours are not set", () => {
    const input = build({
      members,
      planned: [],
      today: TODAY,
      entries: [],
    });

    expect(input.hours[0]).toMatchObject({
      plannedHours: null,
      plannedMinusLogged: null,
    });
  });
});

describe("buildDigestInput: the input cap", () => {
  test(`sends at most ${MAX_DIGEST_ENTRIES} entries, the newest, and counts the rest as left out`, () => {
    const many = Array.from({ length: MAX_DIGEST_ENTRIES + 5 }, (_, i) =>
      entry({ details: `entry ${i}` }),
    );

    const input = build({
      members,
      planned,
      today: TODAY,
      entries: many,
    });

    expect(input.entries).toHaveLength(MAX_DIGEST_ENTRIES);
    expect(input.entries[0].details).toBe(`entry ${MAX_DIGEST_ENTRIES + 4}`);
    expect(input.omittedCount).toBe(5);
    expect(input.recentCount).toBe(MAX_DIGEST_ENTRIES + 5);
  });

  test("leaves nothing out at exactly the cap", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: Array.from({ length: MAX_DIGEST_ENTRIES }, () => entry()),
    });

    expect(input.omittedCount).toBe(0);
  });

  test(`shortens details longer than ${MAX_DETAILS_CHARS} characters and counts the entry`, () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({ details: "x".repeat(MAX_DETAILS_CHARS + 50) }),
        entry({ details: "y".repeat(MAX_DETAILS_CHARS) }),
      ],
    });

    const lengths = input.entries.map((e) => e.details.length);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(MAX_DETAILS_CHARS + 1);
    expect(input.entries.some((e) => e.details.endsWith("…"))).toBe(true);
    expect(input.shortenedCount).toBe(1);
  });

  test(`shortens a meeting field longer than ${MAX_MEETING_FIELD_CHARS} characters`, () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({
          type: "meeting",
          decisions: "d".repeat(MAX_MEETING_FIELD_CHARS + 1),
        }),
      ],
    });

    expect(input.entries[0].decisions).toHaveLength(
      MAX_MEETING_FIELD_CHARS + 1,
    );
    expect(input.entries[0].decisions?.endsWith("…")).toBe(true);
    expect(input.shortenedCount).toBe(1);
  });
});

describe("digestNotice", () => {
  test("says nothing when nothing was left out or shortened", () => {
    expect(
      digestNotice({ omittedCount: 0, shortenedCount: 0, recentCount: 3 }),
    ).toBeNull();
  });

  test("says how many older recent entries were left out", () => {
    expect(
      digestNotice({ omittedCount: 5, shortenedCount: 0, recentCount: 65 }),
    ).toBe(
      "This digest covers the newest 60 of 65 entries from the last 7 days; 5 older entries were left out.",
    );
  });

  test("uses the singular for one entry left out", () => {
    expect(
      digestNotice({ omittedCount: 1, shortenedCount: 0, recentCount: 61 }),
    ).toBe(
      "This digest covers the newest 60 of 61 entries from the last 7 days; 1 older entry was left out.",
    );
  });

  test("says when long entries were shortened", () => {
    expect(
      digestNotice({ omittedCount: 0, shortenedCount: 2, recentCount: 4 }),
    ).toBe("2 long entries were shortened before the digest was written.");
  });

  test("says both when both happened", () => {
    expect(
      digestNotice({ omittedCount: 1, shortenedCount: 1, recentCount: 61 }),
    ).toBe(
      "This digest covers the newest 60 of 61 entries from the last 7 days; 1 older entry was left out. 1 long entry was shortened before the digest was written.",
    );
  });
});

describe("restoreMemberNames", () => {
  const names = [
    { alias: A1, label: "cara@example.com" },
    { alias: A2, label: "carl@example.com (removed)" },
    { alias: A3, label: "zed@example.com" },
  ];

  test("puts each member's name back in place of their alias", () => {
    expect(
      restoreMemberNames(`${A1} and ${A2} met. ${A1} wrote it.`, names),
    ).toBe(
      "cara@example.com and carl@example.com (removed) met. cara@example.com wrote it.",
    );
  });

  // #137: someone may type "Member 1" into an entry, and the model may
  // repeat it. It is not an alias, so no member's name replaces it.
  test("never replaces a typed Member N with a member's name", () => {
    expect(
      restoreMemberNames("Member 1 and Members 2 and 3 said hi.", names),
    ).toBe("Member 1 and Members 2 and 3 said hi.");
  });

  test("restores plural forms, dropping the Member or Members before an alias", () => {
    expect(
      restoreMemberNames(
        `Members ${A1} and ${A2} paired. Member ${A3} reviewed. members ${A1}, ${A3} met.`,
        names,
      ),
    ).toBe(
      "cara@example.com and carl@example.com (removed) paired. zed@example.com reviewed. cara@example.com, zed@example.com met.",
    );
  });

  // Code review on #137: "member" that another word qualifies stays, so a
  // removed member is still called one and the sentence still reads.
  test("keeps a member word that another word qualifies", () => {
    expect(
      restoreMemberNames(
        `Removed member ${A2} logged 3 hours. Both team members ${A1} and ${A3} attended.`,
        names,
      ),
    ).toBe(
      "Removed member carl@example.com (removed) logged 3 hours. Both team members cara@example.com and zed@example.com attended.",
    );
  });

  test("drops the member word at the start of a line or list item", () => {
    expect(
      restoreMemberNames(
        `Summary:\n- Member ${A1}: tests.\n* Members ${A2} and ${A3}: review.\n(Member ${A1}) again`,
        names,
      ),
    ).toBe(
      "Summary:\n- cara@example.com: tests.\n* carl@example.com (removed) and zed@example.com: review.\n(cara@example.com) again",
    );
  });

  test("leaves an alias it does not know as it is", () => {
    expect(restoreMemberNames("M-QQQQQQ did it.", names)).toBe(
      "M-QQQQQQ did it.",
    );
  });

  test("leaves the text as it is when there are no aliases", () => {
    expect(restoreMemberNames("Members of the team met.", [])).toBe(
      "Members of the team met.",
    );
  });

  test("does not match an alias inside a longer code", () => {
    expect(restoreMemberNames(`${A1}X and X${A1}`, names)).toBe(
      `${A1}X and X${A1}`,
    );
  });

  // The function takes any aliases it is given, so one with characters
  // that mean something in a pattern is still matched only as written.
  // Found by mutation testing (#47).
  test("matches an alias with pattern characters only as written", () => {
    expect(
      restoreMemberNames("M.A+B wrote it. MXAAB did not.", [
        { alias: "M.A+B", label: "cara@example.com" },
      ]),
    ).toBe("cara@example.com wrote it. MXAAB did not.");
  });
});

// Cases found by mutation testing (#47, docs/mutation-testing.md).
describe("buildDigestInput: members and entries at the edges", () => {
  test("marks only a removed member's entries as removed, not a current member's", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [entry({ author_id: "cara" })],
    });

    expect(input.entries[0]).toMatchObject({
      author: A1,
      authorRemoved: false,
    });
  });

  test("gives a member listed twice one alias", () => {
    const input = build({
      members: [members[0], members[0], members[2]],
      planned,
      today: TODAY,
      entries: [entry({ author_id: "olivia" })],
    });

    expect(input.names).toEqual([
      { alias: A1, label: "cara@example.com" },
      { alias: A2, label: "olivia@example.com" },
    ]);
    expect(input.entries[0].author).toBe(A2);
  });

  test("leaves out a meeting field that is empty", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({
          type: "meeting",
          attendees: "",
          decisions: "Ship Friday",
          action_items: null,
        }),
      ],
    });

    expect(input.entries[0]).not.toHaveProperty("attendees");
    expect(input.entries[0]).not.toHaveProperty("actionItems");
    expect(input.entries[0].decisions).toBe("Ship Friday");
  });

  // The database allows only the listed types, but entry rows reach this
  // function as plain text, so a type it does not know is still handled.
  test("describes an entry of an unknown type as Other", () => {
    const input = build({
      members,
      planned,
      today: TODAY,
      entries: [
        entry({ author_id: "cara", type: "coding" }),
        entry({ author_id: "cara", type: "work" }),
      ],
    });

    expect(input.entries.map((e) => e.type)).toEqual(["Work", "Other"]);
  });
});

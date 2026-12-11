// Property-based tests for "Project digest" in docs/PRD.md (#48). The
// example tests in project-digest.test.ts pin exact cases; these check that
// the rules hold for any members, entries and day.

import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { summarizeContributions } from "@/lib/contribution-summary";
import { ENTRY_TYPES } from "@/lib/entry-types";
import {
  MAX_DETAILS_CHARS,
  MAX_DIGEST_ENTRIES,
  MAX_MEETING_FIELD_CHARS,
  buildDigestInput,
  recentWindow,
  restoreMemberNames,
  type DigestSourceEntry,
} from "@/lib/project-digest";
import { toSummaryMembers } from "@/lib/summary-members";

const userId = fc.constantFrom("u1", "u2", "u3", "u4", "u5");

const isoDate = fc
  .integer({ min: 0, max: 60 })
  .map((day) =>
    new Date(Date.UTC(2026, 10, 1 + day)).toISOString().slice(0, 10),
  );

const members = fc.uniqueArray(
  fc.record({
    user_id: userId,
    email: fc.constantFrom("a@x.test", "b@x.test", "c@x.test"),
    role: fc.constantFrom("contributor", "overseer"),
    removed: fc.boolean(),
  }),
  { selector: (m) => m.user_id, maxLength: 5 },
);

const planned = fc.array(
  fc.record({
    user_id: userId,
    planned_hours: fc.option(
      fc.integer({ min: 0, max: 10000 }).map((h) => h / 100),
      { nil: null },
    ),
  }),
  { maxLength: 5 },
);

const text = (max: number) => fc.string({ maxLength: max });

const sourceEntry: fc.Arbitrary<DigestSourceEntry> = fc.record({
  author_id: userId,
  entry_date: isoDate,
  hours: fc.integer({ min: 1, max: 2400 }).map((h) => h / 100),
  type: fc.constantFrom(...ENTRY_TYPES),
  details: text(MAX_DETAILS_CHARS + 50),
  attendees: fc.option(text(MAX_MEETING_FIELD_CHARS + 20), { nil: null }),
  decisions: fc.option(text(MAX_MEETING_FIELD_CHARS + 20), { nil: null }),
  action_items: fc.option(text(MAX_MEETING_FIELD_CHARS + 20), { nil: null }),
  created_at: fc
    .integer({ min: 0, max: 1_000_000 })
    .map((s) => new Date(Date.UTC(2026, 10, 1) + s * 1000).toISOString()),
});

// A row as the database returns it may still carry its link; the digest
// must leave it out.
const entry = fc
  .tuple(sourceEntry, fc.option(fc.webUrl(), { nil: null }))
  .map(([e, link]) => ({ ...e, link }));

// The all-time hours rows: author and hours only (#137).
const hoursEntry = fc.record({
  author_id: userId,
  hours: fc.integer({ min: 1, max: 2400 }).map((h) => h / 100),
});

const input = fc.record({
  members,
  planned,
  entries: fc.array(entry, { maxLength: 90 }),
  hoursEntries: fc.array(hoursEntry, { maxLength: 90 }),
  today: isoDate,
});

describe("buildDigestInput, for any project", () => {
  test("sends at most the cap, and sent plus left out is every recent entry", () => {
    fc.assert(
      fc.property(input, (args) => {
        const result = buildDigestInput(args);
        expect(result.entries.length).toBeLessThanOrEqual(MAX_DIGEST_ENTRIES);
        expect(result.entries.length + result.omittedCount).toBe(
          result.recentCount,
        );
      }),
    );
  });

  test("sends only entries in the 7-day window, newest first", () => {
    fc.assert(
      fc.property(input, (args) => {
        const { from, to } = recentWindow(args.today);
        const dates = buildDigestInput(args).entries.map((e) => e.date);
        for (const date of dates) {
          expect(date >= from && date <= to).toBe(true);
        }
        expect(dates).toEqual([...dates].sort().reverse());
      }),
    );
  });

  // Entry text (details and meeting fields) is sent as written, apart from
  // shortening, so an email address or link typed there is sent too (#137).
  test("never sends the link field, an email address as the author, or an over-long field", () => {
    fc.assert(
      fc.property(input, (args) => {
        for (const e of buildDigestInput(args).entries) {
          expect(e.author.includes("@")).toBe(false);
          expect(e.details.length).toBeLessThanOrEqual(MAX_DETAILS_CHARS + 1);
          for (const field of [e.attendees, e.decisions, e.actionItems]) {
            expect((field ?? "").length).toBeLessThanOrEqual(
              MAX_MEETING_FIELD_CHARS + 1,
            );
          }
          expect(Object.keys(e)).not.toContain("link");
        }
      }),
    );
  });

  // PRD: the same numbers as the overseer dashboard, over all dates.
  test("compares the dashboard's all-time numbers for every contributor", () => {
    fc.assert(
      fc.property(input, (args) => {
        // The dashboard sums every entry; the digest gets the same entries'
        // author and hours from its all-time read.
        const dashboard = summarizeContributions(
          toSummaryMembers(args.members, args.planned),
          args.hoursEntries.map((e) => ({
            authorId: e.author_id,
            entryDate: "2026-11-01",
            hours: e.hours,
            type: "work" as const,
          })),
        );
        const hours = buildDigestInput(args).hours;
        expect(hours.map((h) => h.loggedHours)).toEqual(
          dashboard.contributors.map((c) => c.loggedHours),
        );
        expect(hours.map((h) => h.plannedMinusLogged)).toEqual(
          dashboard.contributors.map((c) => c.difference),
        );
      }),
    );
  });
});

// #137: only this digest's own aliases are replaced. Text the model copies
// from an entry, such as "Member 1" or "Members 2 and 3", never gets a
// member's name.
describe("restoreMemberNames, for any text", () => {
  const typedLabel = fc
    .tuple(
      fc.constantFrom("Member", "Members", "member", "members"),
      fc.integer({ min: 0, max: 99 }),
    )
    .map(([word, n]) => `${word} ${n}`);
  const typedText = fc
    .array(fc.oneof(typedLabel, fc.string({ maxLength: 20 })), {
      maxLength: 10,
    })
    .map((parts) => parts.join(" "));

  test("leaves text without this digest's aliases as it is", () => {
    fc.assert(
      fc.property(input, typedText, (args, text) => {
        const { names } = buildDigestInput(args);
        fc.pre(names.every((n) => !text.includes(n.alias)));
        expect(restoreMemberNames(text, names)).toBe(text);
      }),
    );
  });

  test("puts back every alias, so none is left in the digest", () => {
    fc.assert(
      fc.property(input, typedText, (args, text) => {
        const { names } = buildDigestInput(args);
        const digest = [text, ...names.map((n) => n.alias)].join(" and ");
        const restored = restoreMemberNames(digest, names);
        for (const { alias } of names) {
          expect(restored.includes(alias)).toBe(false);
        }
      }),
    );
  });
});

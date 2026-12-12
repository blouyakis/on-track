import { describe, expect, test } from "vitest";
import {
  todayForEntries,
  validateEntry,
  type EntryInput,
} from "@/lib/entry-validation";
import { ENTRY_TYPES } from "@/lib/entry-types";

const TODAY = "2026-11-29";

const valid: EntryInput = {
  date: "2026-11-14",
  hours: "1.5",
  type: "work",
  details: "Wrote the migration.",
  link: "",
};

function errorsFor(input: Partial<EntryInput>, today = TODAY) {
  const result = validateEntry({ ...valid, ...input }, today);
  return result.ok ? [] : result.errors;
}

describe("validateEntry: date", () => {
  test.each(["", "   "])("requires a date (%j)", (date) => {
    expect(errorsFor({ date })).toEqual([
      { field: "date", message: "Date is required." },
    ]);
  });

  test.each([
    "14/11/2026",
    "2026-11-1",
    "yesterday",
    "2026-02-30",
    "2026-13-01",
  ])("rejects %j as not a valid date", (date) => {
    expect(errorsFor({ date })).toEqual([
      { field: "date", message: "Enter a valid date." },
    ]);
  });

  // Found by mutation testing (#47): text before or after a date that is
  // otherwise valid makes it invalid, not a date in the past.
  test.each(["x2026-11-01", "12026-11-01", "2026-11-01x", "2026-11-01 10:00"])(
    "rejects %j, a date with extra text around it",
    (date) => {
      expect(errorsFor({ date })).toEqual([
        { field: "date", message: "Enter a valid date." },
      ]);
    },
  );

  test.each(["2026-11-30", "2027-01-01", "2999-01-01"])(
    "rejects %j because it is after today",
    (date) => {
      expect(errorsFor({ date })).toEqual([
        { field: "date", message: "Date cannot be in the future." },
      ]);
    },
  );

  test.each([TODAY, "2026-11-28", "2020-02-29"])("accepts %j", (date) => {
    expect(errorsFor({ date })).toEqual([]);
  });

  test("measures the future against the today it is given", () => {
    expect(errorsFor({ date: "2026-11-30" }, "2026-11-30")).toEqual([]);
  });
});

describe("validateEntry: hours", () => {
  test.each(["", "  "])("requires hours (%j)", (hours) => {
    expect(errorsFor({ hours })).toEqual([
      { field: "hours", message: "Hours are required." },
    ]);
  });

  // Number() would accept hex, exponents and Infinity; a form should not.
  test.each([
    "abc",
    "1.5h",
    "0x10",
    "1e1",
    "Infinity",
    "NaN",
    "1.",
    ".",
    "1,5",
  ])("rejects %j as not a number", (hours) => {
    expect(errorsFor({ hours })).toEqual([
      { field: "hours", message: "Hours must be a number." },
    ]);
  });

  test.each(["0", "0.0", "-1", "-0.5"])(
    "rejects %j because it is not greater than 0",
    (hours) => {
      expect(errorsFor({ hours })).toEqual([
        { field: "hours", message: "Hours must be greater than 0." },
      ]);
    },
  );

  test.each(["24.01", "25", "100"])(
    "rejects %j because it is more than 24",
    (hours) => {
      expect(errorsFor({ hours })).toEqual([
        { field: "hours", message: "Hours cannot be more than 24." },
      ]);
    },
  );

  // The hours column is numeric(4, 2): more decimals would be rounded by the
  // database, and 0.001 would round to 0 and fail its check.
  test.each(["0.001", "1.234", "23.999", "24.001"])(
    "rejects %j because it has more than two decimal places",
    (hours) => {
      expect(errorsFor({ hours })).toEqual([
        {
          field: "hours",
          message: "Hours can have at most two decimal places.",
        },
      ]);
    },
  );

  test.each([
    ["0.25", 0.25],
    ["0.01", 0.01],
    ["7.5", 7.5],
    [".5", 0.5],
    ["1", 1],
    [" 1.5 ", 1.5],
    ["24", 24],
  ])("accepts %j as %d hours", (hours, expected) => {
    const result = validateEntry({ ...valid, hours }, TODAY);

    expect(result.ok && result.entry.hours).toBe(expected);
  });
});

describe("validateEntry: type", () => {
  test.each(["", "  "])("requires a type (%j)", (type) => {
    expect(errorsFor({ type })).toEqual([
      { field: "type", message: "Type is required." },
    ]);
  });

  // Labels and look-alikes are not types: each type is stored by its own key.
  test.each([
    "task",
    "Work",
    "check-in",
    "Check-in",
    "async update",
    "meetings",
  ])("rejects %j because it is not one of the listed types", (type) => {
    expect(errorsFor({ type })).toEqual([
      { field: "type", message: "Choose a type from the list." },
    ]);
  });

  test("has exactly the eleven types from the PRD", () => {
    expect(ENTRY_TYPES).toHaveLength(11);
  });

  test.each(ENTRY_TYPES)("accepts %j", (type) => {
    const result = validateEntry({ ...valid, type }, TODAY);

    expect(result.ok && result.entry.type).toBe(type);
  });
});

describe("validateEntry: details", () => {
  // The exact text is shared with the form and the end-to-end test.
  test.each(["", "   ", "\n\t "])("requires details (%j)", (details) => {
    expect(errorsFor({ details })).toEqual([
      { field: "details", message: "Details are required." },
    ]);
  });

  test("trims the details it accepts", () => {
    const result = validateEntry(
      { ...valid, details: "  Wrote the migration.\n" },
      TODAY,
    );

    expect(result.ok && result.entry.details).toBe("Wrote the migration.");
  });
});

describe("validateEntry: link", () => {
  test.each(["", "   "])("treats %j as no link", (link) => {
    const result = validateEntry({ ...valid, link }, TODAY);

    expect(result).toEqual({
      ok: true,
      entry: expect.objectContaining({ link: null }),
    });
  });

  // Only web links: the project log renders the link as an href, so schemes
  // such as javascript: must never get through.
  test.each([
    "not a url",
    "example.com",
    "www.example.com/page",
    "https://",
    "http//example.com",
    "javascript:alert(1)",
    "ftp://example.com/file",
    "mailto:someone@example.com",
    "data:text/html,hi",
    // The URL parser would fix these up, but the project log only links
    // text that starts with http:// or https://, so they are rejected.
    "https:example.com",
    "http:/x.com",
    "https://exa\tmple.com",
    "https://example.com/a b",
    // These look like web addresses, but the URL parser cannot read them.
    "https://[::1",
    "http://example.com:99999",
    // Found by mutation testing (#47): the URL parser skips a leading
    // control character, which trimming keeps, so the text would be saved
    // with it.
    "\u0001https://example.com",
  ])("rejects %j as not a valid URL", (link) => {
    expect(errorsFor({ link })).toEqual([
      {
        field: "link",
        message: "Link must be a valid URL starting with http:// or https://.",
      },
    ]);
  });

  test.each([
    [
      "https://github.com/blouyakis/on-track/pull/1",
      "https://github.com/blouyakis/on-track/pull/1",
    ],
    ["http://localhost:3000/projects", "http://localhost:3000/projects"],
    ["  HTTPS://example.com/a?b=c#d  ", "HTTPS://example.com/a?b=c#d"],
  ])("accepts %j", (link, expected) => {
    const result = validateEntry({ ...valid, link }, TODAY);

    expect(result.ok && result.entry.link).toBe(expected);
  });
});

describe("validateEntry: the whole entry", () => {
  test("returns the cleaned-up entry when every rule passes", () => {
    expect(
      validateEntry(
        {
          date: " 2026-11-14 ",
          hours: " 1.5 ",
          type: "meeting",
          details: " Planned the sprint. ",
          link: " https://example.com/notes ",
        },
        TODAY,
      ),
    ).toEqual({
      ok: true,
      entry: {
        date: "2026-11-14",
        hours: 1.5,
        type: "meeting",
        details: "Planned the sprint.",
        link: "https://example.com/notes",
      },
    });
  });

  test("reports every broken field, in form order", () => {
    const result = validateEntry(
      {
        date: "2999-01-01",
        hours: "25",
        type: "task",
        details: " ",
        link: "javascript:alert(1)",
      },
      TODAY,
    );

    expect(result.ok ? [] : result.errors.map((error) => error.field)).toEqual([
      "date",
      "hours",
      "type",
      "details",
      "link",
    ]);
  });

  test("reports every empty required field and nothing for an empty link", () => {
    expect(
      errorsFor({ date: "", hours: "", type: "", details: "", link: "" }),
    ).toEqual([
      { field: "date", message: "Date is required." },
      { field: "hours", message: "Hours are required." },
      { field: "type", message: "Type is required." },
      { field: "details", message: "Details are required." },
    ]);
  });
});

// "Today" is the latest calendar date anywhere, the date at UTC+14. A date is
// in the future only when it is in the future everywhere. No daylight saving
// applies, whatever timezone the server runs in.
describe("todayForEntries", () => {
  test.each([
    [
      "2026-11-29T09:59:59Z",
      "2026-11-29",
      "one second before midnight at UTC+14",
    ],
    ["2026-11-29T10:00:00Z", "2026-11-30", "midnight at UTC+14"],
    ["2026-11-29T00:00:00Z", "2026-11-29", "midnight UTC"],
    ["2026-11-29T23:59:59Z", "2026-11-30", "one second before midnight UTC"],
    [
      "2026-07-04T09:59:59Z",
      "2026-07-04",
      "summer, one second before the change",
    ],
    [
      "2026-07-04T10:00:00Z",
      "2026-07-05",
      "summer, the same hour as in winter",
    ],
    ["2026-03-08T10:00:00Z", "2026-03-09", "the day New York springs forward"],
    ["2026-11-01T10:00:00Z", "2026-11-02", "the day New York falls back"],
    ["2026-02-28T10:00:00Z", "2026-03-01", "the end of February"],
    [
      "2028-02-28T10:00:00Z",
      "2028-02-29",
      "the end of February in a leap year",
    ],
    ["2025-12-31T09:59:59Z", "2025-12-31", "New Year's Eve at UTC+14"],
    ["2025-12-31T10:00:00Z", "2026-01-01", "New Year's Day at UTC+14"],
  ])("at %s it is %s (%s)", (instant, expected) => {
    expect(todayForEntries(new Date(instant))).toBe(expected);
  });
});

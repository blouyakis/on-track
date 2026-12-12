import { EntryControls } from "@/components/entry-controls";
import { EntryTypeBadge } from "@/components/entry-type-badge";
import { emptyStateClass, linkClass } from "@/components/ui";

export type EntryRow = {
  id: string;
  author_id: string;
  entry_date: string;
  hours: number;
  type: string;
  details: string;
  link: string | null;
  attendees: string | null;
  decisions: string | null;
  action_items: string | null;
  created_at: string;
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

// entry_date is a plain calendar date, so it is formatted in UTC to keep the
// day from shifting with the server's time zone.
function formatDate(entryDate: string): string {
  const date = new Date(`${entryDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? entryDate : dateFormat.format(date);
}

// New links are validated as http or https addresses on the server, but rows
// saved before that rule may hold anything. So only plain web addresses become
// clickable here. Anything else (for example a javascript: address) stays text.
function isWebAddress(link: string): boolean {
  return /^https?:\/\//i.test(link);
}

// Who logged an entry: the author's email, with the signed-in user's own
// entries marked. When the email is not known, for example because the list
// of members could not be loaded, the label still tells the two apart.
function authorLabel(email: string | undefined, isCurrentUser: boolean) {
  if (email === undefined) return isCurrentUser ? "You" : "Teammate";
  return isCurrentUser ? `${email} (you)` : email;
}

export function EntryList({
  entries,
  currentUserId,
  authorEmails,
  editableEntryIds = new Set<string>(),
}: {
  entries: readonly EntryRow[];
  currentUserId: string;
  // The email of each member of the project, by user id.
  authorEmails: ReadonlyMap<string, string>;
  // The entries the server says this user may edit and delete. Left out,
  // no entry gets the controls.
  editableEntryIds?: ReadonlySet<string>;
}) {
  if (entries.length === 0) {
    return (
      <p className={emptyStateClass}>
        No entries yet. Add the first one above.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {entries.map((entry) => {
        const details = (
          <EntryDetails
            entry={entry}
            currentUserId={currentUserId}
            authorEmails={authorEmails}
          />
        );
        return (
          <li
            key={entry.id}
            className="rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
          >
            {editableEntryIds.has(entry.id) ? (
              <EntryControls entry={entry}>{details}</EntryControls>
            ) : (
              details
            )}
          </li>
        );
      })}
    </ul>
  );
}

// One entry as the log shows it.
function EntryDetails({
  entry,
  currentUserId,
  authorEmails,
}: {
  entry: EntryRow;
  currentUserId: string;
  authorEmails: ReadonlyMap<string, string>;
}) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <time dateTime={entry.entry_date} className="font-semibold">
          {formatDate(entry.entry_date)}
        </time>
        <EntryTypeBadge type={entry.type} />
        <span className="tabular-nums">{entry.hours} h</span>
        <span className="text-zinc-600 dark:text-zinc-400">
          {authorLabel(
            authorEmails.get(entry.author_id),
            entry.author_id === currentUserId,
          )}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap">
        {entry.details}
      </p>

      {entry.link &&
        (isWebAddress(entry.link) ? (
          <a
            href={entry.link}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-2 inline-block break-all ${linkClass}`}
          >
            {entry.link}
          </a>
        ) : (
          <p className="mt-2 break-all text-sm">{entry.link}</p>
        ))}

      {(entry.attendees || entry.decisions || entry.action_items) && (
        <dl className="mt-3 grid gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-sm sm:grid-cols-[auto_1fr] dark:border-zinc-800">
          {entry.attendees && (
            <>
              <dt className="font-medium text-zinc-700 dark:text-zinc-300">
                Attendees
              </dt>
              <dd className="whitespace-pre-wrap">{entry.attendees}</dd>
            </>
          )}
          {entry.decisions && (
            <>
              <dt className="font-medium text-zinc-700 dark:text-zinc-300">
                Decisions made
              </dt>
              <dd className="whitespace-pre-wrap">{entry.decisions}</dd>
            </>
          )}
          {entry.action_items && (
            <>
              <dt className="font-medium text-zinc-700 dark:text-zinc-300">
                Action items
              </dt>
              <dd className="whitespace-pre-wrap">{entry.action_items}</dd>
            </>
          )}
        </dl>
      )}
    </>
  );
}

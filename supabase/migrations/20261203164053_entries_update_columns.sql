-- Editing an entry changes only the entry's own fields.
--
-- The update policy "Contributors can edit their own entries" checks the new
-- row's author and the user's role in the new row's project. On its own that
-- lets a contributor on two projects move their entry from one to the other,
-- and rewrite when it was created. Limiting the columns that can be updated
-- closes both: project_id, author_id, id and created_at stay as they were
-- when the entry was added. Who may update which rows is still decided by
-- the policy.

revoke update on public.entries from authenticated;

grant update (
  entry_date,
  hours,
  type,
  details,
  link,
  attendees,
  decisions,
  action_items
) on public.entries to authenticated;

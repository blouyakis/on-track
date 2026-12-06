-- The overseer setting a contributor's planned hours.
--
-- memberships stays closed: `authenticated` has no update privilege on it,
-- and Row Level Security has no update policy. The function below is the
-- only way to change planned_hours through the API. It runs as its owner,
-- takes the caller from the session (auth.uid()), and checks for itself that
-- the caller is the project's overseer.
--
-- Only a contributor's row can change. The overseer logs no entries, so has
-- no plan of their own.
--
-- Server code checks the same rules through src/lib/ (planned-hours.ts and
-- canSetPlannedHours in visibility.ts) before it calls this.

-- Sets, or clears with null, one contributor's planned hours. Returns true
-- when the row changed. Returns false for every refusal: the caller is not
-- the project's overseer, the project does not exist, or the user is not a
-- contributor of it. The answer is the same in each case, so it says nothing
-- about whether a project exists.
create function public.set_planned_hours(
  p_project_id uuid,
  p_user_id uuid,
  p_planned_hours numeric
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to set planned hours.' using errcode = '28000';
  end if;

  -- The same limits as src/lib/planned-hours.ts. The column is
  -- numeric(7, 2), which would round a third decimal place silently, so a
  -- value that rounding would change is rejected instead.
  if p_planned_hours is not null and (
    p_planned_hours < 0
    or p_planned_hours > 10000
    or p_planned_hours <> round(p_planned_hours, 2)
  ) then
    raise exception 'Planned hours must be 0 to 10000, with at most two decimal places.'
      using errcode = '22023';
  end if;

  if private.project_role(p_project_id) is distinct from 'overseer' then
    return false;
  end if;

  update public.memberships m
  set planned_hours = p_planned_hours
  where m.project_id = p_project_id
    and m.user_id = p_user_id
    and m.role = 'contributor';

  return found;
end;
$$;

-- New functions in the public schema can be run by every API role unless
-- that is taken away. Signed-out visitors do not get this one.
revoke all on function public.set_planned_hours(uuid, uuid, numeric)
  from public, anon;
grant execute on function public.set_planned_hours(uuid, uuid, numeric)
  to authenticated;

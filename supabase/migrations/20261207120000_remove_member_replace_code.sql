-- The overseer replacing a project's invite code and removing a contributor
-- (#81).
--
-- A removed contributor is not deleted. Their membership row stays, with
-- removed_at set, because their entries reference it (the entries foreign
-- key on project_id, author_id) and still count in the log, the dashboard
-- and the reports, marked as from a removed member.
--
-- private.project_role() returns null for a removed membership. Every Row
-- Level Security policy and every function decides access through it, so a
-- removed contributor loses everything at once: the project and its name,
-- the memberships (even their own row), the entries, the members and the
-- right to add, edit or delete entries. No policy has to change.
--
-- A removed contributor can rejoin with the current invite code, which
-- clears removed_at on the same row. To keep them out, the overseer also
-- replaces the code (PRD, Projects).
--
-- memberships and projects stay closed: `authenticated` still has no update
-- privilege on them. The functions below are the only way to make these
-- changes through the API. Each runs as its owner, takes the caller from the
-- session (auth.uid()) and checks for itself that the caller is the
-- project's overseer.
--
-- Server code checks the same rules through src/lib/visibility.ts
-- (canManageMembers, canRemoveMember) before it calls these.

alter table public.memberships add column removed_at timestamptz;

-- ---------------------------------------------------------------------------
-- A removed membership is no membership
-- ---------------------------------------------------------------------------

create or replace function private.project_role(p_project_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.memberships m
  where m.project_id = p_project_id
    and m.user_id = (select auth.uid())
    and m.removed_at is null
$$;

-- `create or replace` keeps a function's privileges, but the migration
-- states them again so it is safe on any database it runs on.
revoke all on function private.project_role(uuid) from public, anon;
grant execute on function private.project_role(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Joining, and rejoining after being removed
-- ---------------------------------------------------------------------------

-- As before, plus: a removed contributor who enters the current code gets
-- the same membership back, with removed_at cleared, so their entries are
-- no longer marked as removed and their planned hours come back with them.
-- A current member keeps the role they have.
create or replace function public.join_project(p_invite_code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  -- Codes are stored in upper case with no spaces (src/lib/invite-code.ts).
  v_code text := upper(regexp_replace(coalesce(p_invite_code, ''), '\s', '', 'g'));
  v_project_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in to join a project.' using errcode = '28000';
  end if;

  select p.id
  into v_project_id
  from public.projects p
  where p.invite_code = v_code;

  if v_project_id is null then
    return null;
  end if;

  insert into public.memberships (project_id, user_id, role)
  values (v_project_id, v_user_id, 'contributor')
  on conflict (project_id, user_id) do update
    set removed_at = null
    where public.memberships.removed_at is not null;

  return v_project_id;
end;
$$;

revoke all on function public.join_project(text) from public, anon;
grant execute on function public.join_project(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Who is on a project, with removed contributors marked
-- ---------------------------------------------------------------------------

-- The return type gains a column, which `create or replace` cannot do.
drop function public.project_members(uuid);

-- One row per member of the project, removed contributors included and
-- marked, ordered by email. Only a current member gets rows: a removed
-- contributor, a non-member and a project that does not exist all get none.
create function public.project_members(p_project_id uuid)
returns table (user_id uuid, email text, role text, removed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, m.role, m.removed_at is not null
  from public.memberships m
  join auth.users u on u.id = m.user_id
  where m.project_id = p_project_id
    and private.project_role(p_project_id) is not null
  order by u.email, m.user_id
$$;

revoke all on function public.project_members(uuid) from public, anon;
grant execute on function public.project_members(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Planned hours: a removed contributor's row is read-only
-- ---------------------------------------------------------------------------

-- As in 20261206063439_set_planned_hours.sql, plus: the target must be a
-- current contributor. While a contributor is removed, their planned hours
-- stay as they were until they rejoin.
create or replace function public.set_planned_hours(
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
    and m.role = 'contributor'
    and m.removed_at is null;

  return found;
end;
$$;

revoke all on function public.set_planned_hours(uuid, uuid, numeric)
  from public, anon;
grant execute on function public.set_planned_hours(uuid, uuid, numeric)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Replacing the invite code
-- ---------------------------------------------------------------------------

-- Gives the project a new invite code and returns it. The old code stops
-- working at once: it matches no project, so joining with it gives the same
-- answer as a code that never existed. Returns null for every refusal: the
-- caller is not the project's overseer, or the project does not exist.
create function public.replace_invite_code(p_project_id uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to replace the invite code.' using errcode = '28000';
  end if;

  if private.project_role(p_project_id) is distinct from 'overseer' then
    return null;
  end if;

  -- A new code matching an existing one is very unlikely; try again if it
  -- happens, and give up after a few attempts instead of looping forever.
  for attempt in 1..5 loop
    begin
      update public.projects p
      set invite_code = private.new_invite_code()
      where p.id = p_project_id
      returning p.invite_code into v_code;
      exit;
    exception
      when unique_violation then
        v_code := null;
    end;
  end loop;

  if v_code is null then
    raise exception 'Could not make an invite code. Try again.';
  end if;

  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Removing a contributor
-- ---------------------------------------------------------------------------

-- Marks one contributor of the project as removed. Returns true when they
-- were removed. Returns false for every refusal: the caller is not the
-- project's overseer, the project does not exist, or the user is not a
-- current contributor of it. The overseer's own row has the overseer role,
-- so the overseer cannot remove themselves.
create function public.remove_member(p_project_id uuid, p_user_id uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to remove a member.' using errcode = '28000';
  end if;

  if private.project_role(p_project_id) is distinct from 'overseer' then
    return false;
  end if;

  update public.memberships m
  set removed_at = now()
  where m.project_id = p_project_id
    and m.user_id = p_user_id
    and m.user_id <> (select auth.uid())
    and m.role = 'contributor'
    and m.removed_at is null;

  return found;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call the new functions
-- ---------------------------------------------------------------------------

-- New functions in the public schema can be run by every API role unless
-- that is taken away. Signed-out visitors get neither.
revoke all on function public.replace_invite_code(uuid) from public, anon;
revoke all on function public.remove_member(uuid, uuid) from public, anon;

grant execute on function public.replace_invite_code(uuid) to authenticated;
grant execute on function public.remove_member(uuid, uuid) to authenticated;

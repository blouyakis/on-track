-- The project digest's daily limit (#48, PRD "Project digest").
--
-- Each member can get at most 2 digests per project per day. A day starts at
-- 00:00 UTC+14, the same "today" as for entries (todayForEntries in
-- src/lib/entry-validation.ts). Digests in one project do not count against
-- another.
--
-- A run is recorded by claim_digest_run before the request is sent to the AI
-- model, so a run counts even when the model then fails or times out.
-- Requests that fail earlier (not signed in, not a member, at the limit, no
-- recent entries, no API key) never reach this function or are refused by it
-- without writing a row.
--
-- The limit holds under simultaneous requests: claim_digest_run locks the
-- caller's membership row before it counts. A second request from the same
-- member waits for the first to commit, then counts again and sees its run,
-- so with 1 digest left two simultaneous requests give one digest and one
-- refusal.
--
-- digest_runs is closed to the API: Row Level Security is on with no
-- policies, and `authenticated` and `anon` have no privileges on it. The two
-- functions below are the only way in. Each runs as its owner, takes the
-- caller from the session (auth.uid()) and decides membership through
-- private.project_role(), which is null for a removed contributor. Each
-- member reads only their own count; nobody sees another member's.
--
-- Nothing about the prompt or the digest is stored; the digest is not saved.

create table public.digest_runs (
  id bigint generated always as identity primary key,
  project_id uuid not null,
  user_id uuid not null,
  run_day date not null,
  created_at timestamptz not null default now(),
  foreign key (project_id, user_id)
    references public.memberships (project_id, user_id) on delete cascade
);

create index digest_runs_member_day_idx
  on public.digest_runs (project_id, user_id, run_day);

alter table public.digest_runs enable row level security;

revoke all on table public.digest_runs from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The digest day: the date at UTC+14
-- ---------------------------------------------------------------------------

-- UTC+14 has no daylight saving, so a fixed offset is enough and the
-- database's time zone does not matter.
create function private.digest_day(p_at timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select ((p_at at time zone 'UTC') + interval '14 hours')::date
$$;

revoke all on function private.digest_day(timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Claiming a run
-- ---------------------------------------------------------------------------

-- Records one digest run for the caller in the project and returns how many
-- are left today (1 or 0). Returns -1, writing nothing, when the caller has
-- already had 2 today. Returns null, writing nothing, when the caller is not
-- a current member of the project: a non-member, a removed contributor and a
-- project that does not exist all get the same answer.
create function public.claim_digest_run(p_project_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_day date := private.digest_day(now());
  v_limit constant integer := 2;
  v_used integer;
begin
  if v_user_id is null then
    raise exception 'Sign in to get a digest.' using errcode = '28000';
  end if;

  if private.project_role(p_project_id) is null then
    return null;
  end if;

  -- Serialises simultaneous claims by the same member in the same project.
  -- Under read committed, the count below runs after the lock is granted,
  -- so it sees any run a concurrent claim committed first.
  perform 1
  from public.memberships m
  where m.project_id = p_project_id
    and m.user_id = v_user_id
    and m.removed_at is null
  for update;

  if not found then
    return null;
  end if;

  select count(*)
  into v_used
  from public.digest_runs r
  where r.project_id = p_project_id
    and r.user_id = v_user_id
    and r.run_day = v_day;

  if v_used >= v_limit then
    return -1;
  end if;

  insert into public.digest_runs (project_id, user_id, run_day)
  values (p_project_id, v_user_id, v_day);

  return v_limit - v_used - 1;
end;
$$;

revoke all on function public.claim_digest_run(uuid) from public, anon;
grant execute on function public.claim_digest_run(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- How many are left
-- ---------------------------------------------------------------------------

-- The caller's own digests left today in the project, from 2 down to 0, or
-- null when the caller is not a current member.
create function public.digest_runs_left(p_project_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when private.project_role(p_project_id) is null then null
    else greatest(
      0,
      2 - (
        select count(*)::integer
        from public.digest_runs r
        where r.project_id = p_project_id
          and r.user_id = (select auth.uid())
          and r.run_day = private.digest_day(now())
      )
    )
  end
$$;

revoke all on function public.digest_runs_left(uuid) from public, anon;
grant execute on function public.digest_runs_left(uuid) to authenticated;

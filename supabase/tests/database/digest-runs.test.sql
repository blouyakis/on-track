-- The project digest's daily limit (#48): 2 digests per member per project
-- per day, counted in the database.
--
-- Run with `npx supabase test db` against the local stack. Everything here
-- happens in one transaction that is rolled back, so no data is left behind.
--
-- Each block signs in as one user the way the API does: the role becomes
-- `authenticated` and the user's id is the `sub` claim of the request.
-- `reset role` goes back to the database owner, who can see every row.
--
-- pgTAP runs in one session, so two requests at the same time cannot be
-- tested here. claim_digest_run locks the caller's membership row before it
-- counts, which makes a second simultaneous request wait and then see the
-- first one's run; the pull request for #48 records a two-session check.

begin;

create extension if not exists pgtap with schema extensions;

select plan(28);

-- Olivia oversees Capstone, where Carl and Cara are contributors and Rex was
-- removed. Sam is on no part of Capstone; he oversees a project of his own,
-- where Cara is also a contributor.
insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'olivia@ontrack.test'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'carl@ontrack.test'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'cara@ontrack.test'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'rex@ontrack.test'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'sam@ontrack.test');

insert into public.projects (id, name, invite_code, created_by)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Capstone',
    'TESTD-IGS01',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Sam''s project',
    'TESTD-IGS02',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  );

insert into public.memberships (project_id, user_id, role, removed_at)
values
  ('10000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'overseer', null),
  ('10000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'contributor', null),
  ('10000000-0000-4000-8000-000000000001', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'contributor', null),
  ('10000000-0000-4000-8000-000000000001', 'ffffffff-ffff-4fff-8fff-ffffffffffff', 'contributor', now()),
  ('20000000-0000-4000-8000-000000000002', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'overseer', null),
  ('20000000-0000-4000-8000-000000000002', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'contributor', null);

-- ---------------------------------------------------------------------------
-- The table is closed: the functions are the only way in
-- ---------------------------------------------------------------------------

select is(
  (select relrowsecurity from pg_class where oid = 'public.digest_runs'::regclass),
  true,
  'digest_runs has Row Level Security enabled'
);

-- ---------------------------------------------------------------------------
-- A day starts at 00:00 UTC+14, the same "today" as for entries
-- ---------------------------------------------------------------------------

select is(
  private.digest_day('2026-12-09 09:59:59+00'),
  '2026-12-09'::date,
  'at 09:59:59 UTC it is still the same day at UTC+14'
);

select is(
  private.digest_day('2026-12-09 10:00:00+00'),
  '2026-12-10'::date,
  'at 10:00 UTC the next day has started at UTC+14'
);

-- A run Cara got yesterday does not count against today.
insert into public.digest_runs (project_id, user_id, run_day)
values (
  '10000000-0000-4000-8000-000000000001',
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  private.digest_day(now()) - 1
);

-- ---------------------------------------------------------------------------
-- Carl, a contributor, uses his 2 digests
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select throws_ok(
  $$ select * from public.digest_runs $$,
  '42501',
  null,
  'a member cannot read digest_runs directly'
);

select throws_ok(
  $$ insert into public.digest_runs (project_id, user_id, run_day)
     values ('10000000-0000-4000-8000-000000000001',
             'cccccccc-cccc-4ccc-8ccc-cccccccccccc', current_date) $$,
  '42501',
  null,
  'a member cannot add a run directly'
);

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  2,
  'a contributor starts the day with 2 digests left'
);

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  1,
  'the first claim is allowed and leaves 1'
);

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  1,
  'after one digest, 1 is left'
);

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  0,
  'the second claim is allowed and leaves 0'
);

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  -1,
  'the third claim of the day is refused'
);

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  0,
  'at the limit, 0 are left'
);

-- ---------------------------------------------------------------------------
-- Cara: Carl's runs and yesterday's run do not count against her
-- ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", "role": "authenticated"}';

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  2,
  'another member''s runs and yesterday''s run do not count'
);

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  1,
  'Cara can get a digest in Capstone'
);

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  0,
  'Cara can get a second digest in Capstone'
);

select is(
  public.digest_runs_left('20000000-0000-4000-8000-000000000002'),
  2,
  'digests in one project do not count against another'
);

select is(
  public.claim_digest_run('20000000-0000-4000-8000-000000000002'),
  1,
  'Cara can still get a digest in her other project'
);

-- ---------------------------------------------------------------------------
-- The overseer is a member too
-- ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  1,
  'the overseer can get a digest'
);

-- ---------------------------------------------------------------------------
-- No membership: no digest and no count
-- ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  null,
  'a non-member cannot claim a digest'
);

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  null,
  'a non-member gets no count'
);

select is(
  public.claim_digest_run('30000000-0000-4000-8000-000000000003'),
  null,
  'a project that does not exist gives the same answer'
);

set local request.jwt.claims to '{"sub": "ffffffff-ffff-4fff-8fff-ffffffffffff", "role": "authenticated"}';

select is(
  public.claim_digest_run('10000000-0000-4000-8000-000000000001'),
  null,
  'a removed contributor cannot claim a digest'
);

select is(
  public.digest_runs_left('10000000-0000-4000-8000-000000000001'),
  null,
  'a removed contributor gets no count'
);

set local request.jwt.claims to '{"role": "authenticated"}';

select throws_ok(
  $$ select public.claim_digest_run('10000000-0000-4000-8000-000000000001') $$,
  '28000',
  null,
  'a request with no user is refused'
);

reset role;

set local role anon;

select throws_ok(
  $$ select public.claim_digest_run('10000000-0000-4000-8000-000000000001') $$,
  '42501',
  null,
  'anon cannot call claim_digest_run'
);

select throws_ok(
  $$ select public.digest_runs_left('10000000-0000-4000-8000-000000000001') $$,
  '42501',
  null,
  'anon cannot call digest_runs_left'
);

reset role;

-- ---------------------------------------------------------------------------
-- What was written
-- ---------------------------------------------------------------------------

select is(
  (select count(*)::int from public.digest_runs
   where user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  2,
  'the refused third claim wrote no run'
);

select is(
  (select count(*)::int from public.digest_runs
   where user_id in ('dddddddd-dddd-4ddd-8ddd-dddddddddddd',
                     'ffffffff-ffff-4fff-8fff-ffffffffffff')),
  0,
  'refused non-members and removed members wrote no run'
);

select is(
  (select count(*)::int from public.digest_runs
   where user_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
     and run_day = private.digest_day(now())),
  3,
  'Cara''s runs are counted per project'
);

select * from finish();

rollback;

-- Setting a contributor's planned hours, for the overseer dashboard.
--
-- Run with `npx supabase test db` against the local stack. Everything here
-- happens in one transaction that is rolled back, so no data is left behind.
--
-- Each block signs in as one user the way the API does: the role becomes
-- `authenticated` and the user's id is the `sub` claim of the request.
-- `reset role` goes back to the database owner, who can see every row, to
-- check what was written.

begin;

create extension if not exists pgtap with schema extensions;

select plan(22);

-- Olivia oversees Capstone, where Carl and Cara are contributors. Sam is on
-- no part of Capstone; he oversees a project of his own, where Cara is also
-- a contributor.
insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'olivia@ontrack.test'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'carl@ontrack.test'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'cara@ontrack.test'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'sam@ontrack.test');

insert into public.projects (id, name, invite_code, created_by)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Capstone',
    'TESTP-LAN01',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Sam''s project',
    'TESTP-LAN02',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  );

insert into public.memberships (project_id, user_id, role, planned_hours)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'overseer',
    null
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'contributor',
    null
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'contributor',
    30
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'overseer',
    null
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'contributor',
    5
  );

-- ---------------------------------------------------------------------------
-- The overseer sets a contributor's planned hours
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    12.5
  ),
  true,
  'the overseer can set a contributor''s planned hours'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    null
  ),
  true,
  'the overseer can clear a contributor''s planned hours'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    10
  ),
  false,
  'the overseer cannot set planned hours for themselves'
);

select is(
  public.set_planned_hours(
    '20000000-0000-4000-8000-000000000002',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    99
  ),
  false,
  'the overseer cannot set planned hours in a project they do not oversee'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    10
  ),
  false,
  'the overseer cannot set planned hours for someone not in the project'
);

select lives_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      0
    )
  $$,
  '0 planned hours are accepted'
);

select lives_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      10000
    )
  $$,
  'the upper limit of 10000 is accepted'
);

select throws_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      -1
    )
  $$,
  '22023',
  null,
  'negative planned hours are rejected'
);

select throws_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      10000.01
    )
  $$,
  '22023',
  null,
  'more than 10000 planned hours are rejected'
);

select throws_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      1.255
    )
  $$,
  '22023',
  null,
  'planned hours with more than two decimal places are rejected, not rounded'
);

select lives_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      12.5
    )
  $$,
  'the overseer can set them again'
);

reset role;

select results_eq(
  $$
    select user_id, planned_hours
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
    order by user_id
  $$,
  $$
    values
      ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, null::numeric),
      ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 12.5::numeric),
      ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid, null::numeric)
  $$,
  'only the contributors'' planned hours changed, to what the overseer set'
);

select is(
  (
    select planned_hours
    from public.memberships
    where project_id = '20000000-0000-4000-8000-000000000002'
      and user_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
  ),
  5::numeric,
  'the same contributor''s plan in another project is untouched'
);

-- ---------------------------------------------------------------------------
-- A contributor is refused
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    99
  ),
  false,
  'a contributor cannot set a teammate''s planned hours'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    99
  ),
  false,
  'a contributor cannot set their own planned hours'
);

select throws_ok(
  $$
    update public.memberships
    set planned_hours = 99
    where user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  $$,
  '42501',
  null,
  'a contributor cannot update memberships directly'
);

-- ---------------------------------------------------------------------------
-- No membership, no change
-- ---------------------------------------------------------------------------

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    99
  ),
  false,
  'a user with no membership in the project cannot set planned hours'
);

select is(
  public.set_planned_hours(
    gen_random_uuid(),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    99
  ),
  false,
  'a project that does not exist gives the same answer'
);

select is(
  public.set_planned_hours(null, null, 99),
  false,
  'a missing project and user give the same answer'
);

select throws_ok(
  $$
    update public.memberships
    set planned_hours = 99
    where project_id = '10000000-0000-4000-8000-000000000001'
  $$,
  '42501',
  null,
  'a signed-in user cannot update memberships directly'
);

reset role;

select is(
  (
    select planned_hours
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  ),
  12.5::numeric,
  'the refused calls changed nothing'
);

-- ---------------------------------------------------------------------------
-- Signed-out visitors
-- ---------------------------------------------------------------------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
  $$
    select public.set_planned_hours(
      '10000000-0000-4000-8000-000000000001',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      99
    )
  $$,
  '42501',
  null,
  'a signed-out visitor cannot set planned hours'
);

reset role;

select * from finish();

rollback;

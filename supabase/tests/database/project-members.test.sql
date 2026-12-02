-- Who is on a project, for the project log: each entry shows who logged it,
-- and the log can be filtered by contributor.
--
-- Run with `npx supabase test db` against the local stack. Everything here
-- happens in one transaction that is rolled back, so no data is left behind.
--
-- Each block signs in as one user the way the API does: the role becomes
-- `authenticated` and the user's id is the `sub` claim of the request.

begin;

create extension if not exists pgtap with schema extensions;

select plan(8);

-- Olivia oversees Capstone, where Carl and Cara are contributors. Sam is on
-- no part of Capstone; he oversees a project of his own.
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
    'TESTM-EMBR1',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Sam''s project',
    'TESTM-EMBR2',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  );

insert into public.memberships (project_id, user_id, role)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'overseer'
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'contributor'
  ),
  (
    '10000000-0000-4000-8000-000000000001',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'contributor'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'overseer'
  );

-- ---------------------------------------------------------------------------
-- Members see who is on their project
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select results_eq(
  $$
    select user_id, email, role
    from public.project_members('10000000-0000-4000-8000-000000000001')
  $$,
  $$
    values
      ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid, 'cara@ontrack.test'::text, 'contributor'::text),
      ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 'carl@ontrack.test'::text, 'contributor'::text),
      ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, 'olivia@ontrack.test'::text, 'overseer'::text)
  $$,
  'a contributor gets every member of their project, ordered by email'
);

select is(
  (
    select count(*)::int
    from public.project_members('20000000-0000-4000-8000-000000000002')
  ),
  0,
  'a member of one project gets no one from a project they are not in'
);

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select results_eq(
  $$
    select email, role
    from public.project_members('10000000-0000-4000-8000-000000000001')
  $$,
  $$
    values
      ('cara@ontrack.test'::text, 'contributor'::text),
      ('carl@ontrack.test'::text, 'contributor'::text),
      ('olivia@ontrack.test'::text, 'overseer'::text)
  $$,
  'the overseer gets every member of their project'
);

-- ---------------------------------------------------------------------------
-- No membership, no data
-- ---------------------------------------------------------------------------

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  (
    select count(*)::int
    from public.project_members('10000000-0000-4000-8000-000000000001')
  ),
  0,
  'a user with no membership in the project gets no members'
);

select is(
  (select count(*)::int from public.project_members(gen_random_uuid())),
  0,
  'a project that does not exist gives the same empty answer'
);

select is(
  (select count(*)::int from public.project_members(null)),
  0,
  'a missing project id gives the same empty answer'
);

select results_eq(
  $$
    select email
    from public.project_members('20000000-0000-4000-8000-000000000002')
  $$,
  $$ values ('sam@ontrack.test'::text) $$,
  'the same user gets the members of the project they are in'
);

reset role;
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
  $$
    select *
    from public.project_members('10000000-0000-4000-8000-000000000001')
  $$,
  '42501',
  null,
  'a signed-out visitor cannot ask who is on a project'
);

reset role;

select * from finish();

rollback;

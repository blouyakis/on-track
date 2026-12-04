-- Who can read, edit and delete a project's entries.
--
-- Run with `npx supabase test db` against the local stack. Everything here
-- happens in one transaction that is rolled back, so no data is left behind.
--
-- Each block signs in as one user the way the API does: the role becomes
-- `authenticated` and the user's id is the `sub` claim of the request. Row
-- Level Security hides rows rather than raising an error, so a refused update
-- or delete changes nothing, and the checks after it read the row back as the
-- database owner.

begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- Olivia oversees Capstone, where Carl and Cara are contributors. Sam
-- oversees a second project, where Carl is also a contributor. Sam has no
-- membership in Capstone.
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
    'TESTE-NTRY1',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Sam''s project',
    'TESTE-NTRY2',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  );

insert into public.memberships (project_id, user_id, role)
values
  ('10000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'overseer'),
  ('10000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'contributor'),
  ('10000000-0000-4000-8000-000000000001', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'contributor'),
  ('20000000-0000-4000-8000-000000000002', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'overseer'),
  ('20000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'contributor');

-- Carl's entry and Cara's entry, both in Capstone.
insert into public.entries (id, project_id, author_id, entry_date, hours, type, details)
values
  (
    'c0000000-0000-4000-8000-00000000000c',
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    '2026-11-20',
    1.5,
    'work',
    'Carl''s entry'
  ),
  (
    'e0000000-0000-4000-8000-00000000000e',
    '10000000-0000-4000-8000-000000000001',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '2026-11-21',
    1,
    'meeting',
    'Cara''s entry'
  );

-- ---------------------------------------------------------------------------
-- A contributor edits their own entry, and no one else's
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

update public.entries
set details = 'Carl''s entry, edited', attendees = 'Carl, Cara'
where id = 'c0000000-0000-4000-8000-00000000000c';

update public.entries
set details = 'Changed by Carl'
where id = 'e0000000-0000-4000-8000-00000000000e';

delete from public.entries
where id = 'e0000000-0000-4000-8000-00000000000e';

reset role;

select results_eq(
  $$
    select details, attendees
    from public.entries
    where id = 'c0000000-0000-4000-8000-00000000000c'
  $$,
  $$ values ('Carl''s entry, edited'::text, 'Carl, Cara'::text) $$,
  'a contributor can edit their own entry, including the meeting fields'
);

select results_eq(
  $$
    select details
    from public.entries
    where id = 'e0000000-0000-4000-8000-00000000000e'
  $$,
  $$ values ('Cara''s entry'::text) $$,
  'a contributor cannot edit or delete another contributor''s entry'
);

-- ---------------------------------------------------------------------------
-- The overseer reads every entry but changes none
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  (
    select count(*)::int
    from public.entries
    where project_id = '10000000-0000-4000-8000-000000000001'
  ),
  2,
  'the overseer can read every entry in their project'
);

update public.entries
set details = 'Changed by Olivia'
where id = 'c0000000-0000-4000-8000-00000000000c';

delete from public.entries
where id = 'e0000000-0000-4000-8000-00000000000e';

reset role;

select results_eq(
  $$
    select details
    from public.entries
    where id = 'c0000000-0000-4000-8000-00000000000c'
  $$,
  $$ values ('Carl''s entry, edited'::text) $$,
  'the overseer cannot edit a contributor''s entry'
);

select is(
  (
    select count(*)::int
    from public.entries
    where id = 'e0000000-0000-4000-8000-00000000000e'
  ),
  1,
  'the overseer cannot delete a contributor''s entry'
);

-- ---------------------------------------------------------------------------
-- No membership, no data
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  (
    select count(*)::int
    from public.entries
    where project_id = '10000000-0000-4000-8000-000000000001'
  ),
  0,
  'a user with no membership in the project reads none of its entries'
);

update public.entries
set details = 'Changed by Sam'
where id = 'c0000000-0000-4000-8000-00000000000c';

delete from public.entries
where id = 'e0000000-0000-4000-8000-00000000000e';

reset role;

select results_eq(
  $$
    select details
    from public.entries
    where id = 'c0000000-0000-4000-8000-00000000000c'
  $$,
  $$ values ('Carl''s entry, edited'::text) $$,
  'a user with no membership cannot edit the project''s entries'
);

select is(
  (
    select count(*)::int
    from public.entries
    where id = 'e0000000-0000-4000-8000-00000000000e'
  ),
  1,
  'a user with no membership cannot delete the project''s entries'
);

-- ---------------------------------------------------------------------------
-- Editing changes the entry's own fields, not where it belongs
-- ---------------------------------------------------------------------------

-- Carl is a contributor in both projects, so the update policy alone would
-- let him move his Capstone entry into Sam's project.
set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select throws_ok(
  $$
    update public.entries
    set project_id = '20000000-0000-4000-8000-000000000002'
    where id = 'c0000000-0000-4000-8000-00000000000c'
  $$,
  '42501',
  null,
  'a contributor cannot move their entry to another project'
);

select throws_ok(
  $$
    update public.entries
    set created_at = '2020-01-01T00:00:00Z'
    where id = 'c0000000-0000-4000-8000-00000000000c'
  $$,
  '42501',
  null,
  'a contributor cannot change when their entry was created'
);

reset role;

-- ---------------------------------------------------------------------------
-- A contributor deletes their own entry
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

delete from public.entries
where id = 'c0000000-0000-4000-8000-00000000000c';

reset role;

select is(
  (
    select count(*)::int
    from public.entries
    where id = 'c0000000-0000-4000-8000-00000000000c'
  ),
  0,
  'a contributor can delete their own entry'
);

-- ---------------------------------------------------------------------------
-- Signed-out visitors
-- ---------------------------------------------------------------------------

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
  $$ select * from public.entries $$,
  '42501',
  null,
  'a signed-out visitor cannot read entries'
);

select throws_ok(
  $$
    update public.entries
    set details = 'Changed by a visitor'
    where id = 'e0000000-0000-4000-8000-00000000000e'
  $$,
  '42501',
  null,
  'a signed-out visitor cannot edit entries'
);

select throws_ok(
  $$
    delete from public.entries
    where id = 'e0000000-0000-4000-8000-00000000000e'
  $$,
  '42501',
  null,
  'a signed-out visitor cannot delete entries'
);

reset role;

select * from finish();

rollback;

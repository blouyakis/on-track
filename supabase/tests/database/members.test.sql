-- Replacing a project's invite code and removing a contributor (#81).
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

select plan(59);

-- Olivia oversees Capstone, where Carl and Rita are contributors. Rita has
-- logged an entry and has planned hours. Sam is not on Capstone; he
-- oversees a project of his own, where Rita is also a contributor. Nina is
-- on no project yet.
insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'olivia@ontrack.test'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'carl@ontrack.test'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'rita@ontrack.test'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'sam@ontrack.test'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'nina@ontrack.test');

insert into public.projects (id, name, invite_code, created_by)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'Capstone',
    'TESTM-EMB01',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Sam''s project',
    'TESTM-EMB02',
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
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    'contributor',
    8
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'overseer',
    null
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    'contributor',
    null
  );

insert into public.entries (
  id, project_id, author_id, entry_date, hours, type, details
)
values (
  '30000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000001',
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  '2026-11-20',
  2,
  'work',
  'Rita''s work'
);

-- ===========================================================================
-- Replacing the invite code
-- ===========================================================================

-- A contributor is refused.
set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select is(
  public.replace_invite_code('10000000-0000-4000-8000-000000000001'),
  null,
  'a contributor cannot replace the invite code'
);

-- A user with no membership is refused, with the same answer as a project
-- that does not exist.
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  public.replace_invite_code('10000000-0000-4000-8000-000000000001'),
  null,
  'a user with no membership cannot replace the invite code'
);

select is(
  public.replace_invite_code(gen_random_uuid()),
  null,
  'a project that does not exist gives the same answer'
);

select is(
  public.replace_invite_code(null),
  null,
  'a missing project gives the same answer'
);

select throws_ok(
  $$
    update public.projects
    set invite_code = 'AAAAA-AAAAA'
    where id = '10000000-0000-4000-8000-000000000001'
  $$,
  '42501',
  null,
  'a signed-in user cannot update projects directly'
);

-- A signed-out visitor is refused.
reset role;
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
  $$ select public.replace_invite_code('10000000-0000-4000-8000-000000000001') $$,
  '42501',
  null,
  'a signed-out visitor cannot replace the invite code'
);

reset role;

select is(
  (
    select invite_code
    from public.projects
    where id = '10000000-0000-4000-8000-000000000001'
  ),
  'TESTM-EMB01',
  'the refused calls left the code as it was'
);

-- The overseer replaces the code.
set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select ok(
  set_config(
    'test.new_code',
    public.replace_invite_code('10000000-0000-4000-8000-000000000001'),
    true
  ) is not null,
  'the overseer can replace the invite code'
);

reset role;

select isnt(
  current_setting('test.new_code'),
  'TESTM-EMB01',
  'the overseer gets a new code'
);

select matches(
  current_setting('test.new_code'),
  '^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$',
  'the new code has the same form as every invite code'
);

select is(
  (
    select invite_code
    from public.projects
    where id = '10000000-0000-4000-8000-000000000001'
  ),
  current_setting('test.new_code'),
  'the new code is stored on the project'
);

select is(
  (
    select invite_code
    from public.projects
    where id = '20000000-0000-4000-8000-000000000002'
  ),
  'TESTM-EMB02',
  'another project''s code is untouched'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  public.project_invite_code('10000000-0000-4000-8000-000000000001'),
  current_setting('test.new_code'),
  'the overseer reads the new code at once'
);

-- The old code joins nothing, with the same answer as a code that never
-- existed.
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "role": "authenticated"}';

select is(
  public.join_project('TESTM-EMB01'),
  null,
  'the old code joins nothing'
);

select is(
  public.join_project('NEVER-EXIST'),
  null,
  'a code that never existed gives the same answer'
);

reset role;

select is(
  (
    select count(*)::int
    from public.memberships
    where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  ),
  0,
  'the old code made no membership'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "role": "authenticated"}';

select is(
  public.join_project(current_setting('test.new_code')),
  '10000000-0000-4000-8000-000000000001'::uuid,
  'the new code joins the project'
);

reset role;

-- ===========================================================================
-- Removing a contributor: who is refused
-- ===========================================================================

-- A contributor is refused, for a teammate, for themselves and for the
-- overseer.
set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  false,
  'a contributor cannot remove a teammate'
);

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  ),
  false,
  'a contributor cannot remove themselves'
);

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  false,
  'a contributor cannot remove the overseer'
);

select throws_ok(
  $$
    update public.memberships
    set removed_at = now()
    where user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  $$,
  '42501',
  null,
  'a contributor cannot update memberships directly'
);

-- A user with no membership is refused.
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "role": "authenticated"}';

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  false,
  'a user with no membership cannot remove a contributor'
);

select is(
  public.remove_member(gen_random_uuid(), 'ffffffff-ffff-4fff-8fff-ffffffffffff'),
  false,
  'a project that does not exist gives the same answer'
);

-- A signed-out visitor is refused.
reset role;
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok(
  $$
    select public.remove_member(
      '10000000-0000-4000-8000-000000000001',
      'ffffffff-ffff-4fff-8fff-ffffffffffff'
    )
  $$,
  '42501',
  null,
  'a signed-out visitor cannot remove a contributor'
);

reset role;

-- The overseer is refused for themselves, for a non-member, and in a
-- project they do not oversee.
set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  false,
  'the overseer cannot remove themselves'
);

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ),
  false,
  'the overseer cannot remove someone not in the project'
);

select is(
  public.remove_member(
    '20000000-0000-4000-8000-000000000002',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  false,
  'the overseer cannot remove a contributor of a project they do not oversee'
);

reset role;

select is(
  (
    select count(*)::int
    from public.memberships
    where removed_at is not null
  ),
  0,
  'the refused calls removed nobody'
);

-- ===========================================================================
-- The overseer removes Rita
-- ===========================================================================

set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  true,
  'the overseer can remove a contributor'
);

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  false,
  'a contributor who is already removed cannot be removed again'
);

-- The overseer still sees Rita, marked as removed, with her entry and her
-- planned hours.
select results_eq(
  $$
    select email, role, removed
    from public.project_members('10000000-0000-4000-8000-000000000001')
  $$,
  $$
    values
      ('carl@ontrack.test', 'contributor', false),
      ('nina@ontrack.test', 'contributor', false),
      ('olivia@ontrack.test', 'overseer', false),
      ('rita@ontrack.test', 'contributor', true)
  $$,
  'the overseer sees the removed contributor in the members, marked as removed'
);

select is(
  (
    select count(*)::int
    from public.entries
    where author_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  1,
  'the overseer still sees the removed contributor''s entry'
);

select is(
  (
    select planned_hours
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  8::numeric,
  'the overseer still sees the removed contributor''s planned hours'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    20
  ),
  false,
  'the overseer cannot change a removed contributor''s planned hours'
);

-- A teammate still sees Rita's entry, and Rita as removed.
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "role": "authenticated"}';

select is(
  (
    select count(*)::int
    from public.entries
    where author_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  1,
  'a teammate still sees the removed contributor''s entry'
);

select is(
  (
    select removed
    from public.project_members('10000000-0000-4000-8000-000000000001')
    where email = 'rita@ontrack.test'
  ),
  true,
  'a teammate sees the removed contributor marked as removed'
);

-- ===========================================================================
-- A removed contributor gets nothing from the project
-- ===========================================================================

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "ffffffff-ffff-4fff-8fff-ffffffffffff", "role": "authenticated"}';

select is_empty(
  $$
    select name
    from public.projects
    where id = '10000000-0000-4000-8000-000000000001'
  $$,
  'a removed contributor cannot read the project, not even its name'
);

select is_empty(
  $$
    select user_id
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  $$,
  'a removed contributor cannot read even their own membership row'
);

select is_empty(
  $$
    select user_id
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
  $$,
  'a removed contributor cannot read the project''s memberships'
);

select is_empty(
  $$
    select id
    from public.entries
    where project_id = '10000000-0000-4000-8000-000000000001'
  $$,
  'a removed contributor cannot read the project''s entries, not even their own'
);

select is_empty(
  $$ select user_id from public.project_members('10000000-0000-4000-8000-000000000001') $$,
  'a removed contributor gets no members'
);

select throws_ok(
  $$
    insert into public.entries (project_id, author_id, entry_date, hours, type, details)
    values (
      '10000000-0000-4000-8000-000000000001',
      'ffffffff-ffff-4fff-8fff-ffffffffffff',
      '2026-11-21',
      1,
      'work',
      'After removal'
    )
  $$,
  '42501',
  null,
  'a removed contributor cannot add an entry'
);

update public.entries
set details = 'Changed after removal'
where id = '30000000-0000-4000-8000-000000000003';

delete from public.entries
where id = '30000000-0000-4000-8000-000000000003';

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  ),
  false,
  'a removed contributor cannot remove anyone'
);

select is(
  public.remove_member(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff'
  ),
  false,
  'a removed contributor cannot remove themselves'
);

select is(
  public.replace_invite_code('10000000-0000-4000-8000-000000000001'),
  null,
  'a removed contributor cannot replace the invite code'
);

select is(
  public.project_invite_code('10000000-0000-4000-8000-000000000001'),
  null,
  'a removed contributor cannot read the invite code'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    99
  ),
  false,
  'a removed contributor cannot set planned hours, not even their own'
);

select is(
  (
    select count(*)::int
    from public.projects
    where id = '20000000-0000-4000-8000-000000000002'
  ),
  1,
  'a removed contributor still reads the other project they are on'
);

reset role;

select is(
  (
    select details
    from public.entries
    where id = '30000000-0000-4000-8000-000000000003'
  ),
  'Rita''s work',
  'a removed contributor cannot edit or delete their entry'
);

select results_eq(
  $$
    select invite_code
    from public.projects
    where id = '10000000-0000-4000-8000-000000000001'
  $$,
  $$ values (current_setting('test.new_code')) $$,
  'the removed contributor''s refused calls left the invite code as it was'
);

select results_eq(
  $$
    select user_id, removed_at is not null, planned_hours
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id in (
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        'ffffffff-ffff-4fff-8fff-ffffffffffff'
      )
    order by user_id
  $$,
  $$
    values
      ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, false, null::numeric),
      ('ffffffff-ffff-4fff-8fff-ffffffffffff'::uuid, true, 8::numeric)
  $$,
  'and removed nobody else and changed no planned hours'
);

-- ===========================================================================
-- Rejoining with the current code
-- ===========================================================================

set local role authenticated;
set local request.jwt.claims to '{"sub": "ffffffff-ffff-4fff-8fff-ffffffffffff", "role": "authenticated"}';

select is(
  public.join_project('TESTM-EMB01'),
  null,
  'a removed contributor cannot rejoin with the replaced code'
);

select is(
  public.join_project(current_setting('test.new_code')),
  '10000000-0000-4000-8000-000000000001'::uuid,
  'a removed contributor can rejoin with the current code'
);

reset role;

select results_eq(
  $$
    select role, removed_at, planned_hours
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  $$,
  $$ values ('contributor', null::timestamptz, 8::numeric) $$,
  'rejoining reuses the same membership, with removed_at cleared and the planned hours back'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "ffffffff-ffff-4fff-8fff-ffffffffffff", "role": "authenticated"}';

select is(
  (
    select count(*)::int
    from public.entries
    where project_id = '10000000-0000-4000-8000-000000000001'
  ),
  1,
  'after rejoining, the contributor reads the project''s entries again'
);

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "role": "authenticated"}';

select is(
  (
    select removed
    from public.project_members('10000000-0000-4000-8000-000000000001')
    where email = 'rita@ontrack.test'
  ),
  false,
  'after rejoining, the contributor is no longer marked as removed'
);

select is(
  public.set_planned_hours(
    '10000000-0000-4000-8000-000000000001',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    20
  ),
  true,
  'after rejoining, the overseer can change their planned hours again'
);

-- The overseer entering the current code keeps the overseer role.
select is(
  public.join_project(current_setting('test.new_code')),
  '10000000-0000-4000-8000-000000000001'::uuid,
  'the overseer entering the current code gets the project back'
);

reset role;

select is(
  (
    select role
    from public.memberships
    where project_id = '10000000-0000-4000-8000-000000000001'
      and user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  'overseer',
  'and stays the overseer'
);

select * from finish();

rollback;

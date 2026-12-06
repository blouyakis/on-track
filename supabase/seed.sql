-- Local development seed, loaded by `npx supabase db reset`.
--
-- Two seeded users: a contributor on "Demo Project", and an overseer of
-- "Overseen Demo Project", where the same contributor is the one
-- contributor. The emails and password below are LOCAL-ONLY demo
-- credentials: they exist only in a database built from
-- this file and protect nothing real. Never reuse them anywhere else, and
-- never run this file against a hosted project.

-- ---------------------------------------------------------------------------
-- Demo contributor (a real Supabase Auth user, so Row Level Security applies)
-- ---------------------------------------------------------------------------

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new
)
values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-4111-8111-111111111111',
  'authenticated',
  'authenticated',
  'demo.contributor@ontrack.local',
  extensions.crypt('ontrack-local-demo', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{"name": "Demo Contributor"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

insert into auth.identities (
  id,
  user_id,
  provider_id,
  provider,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  gen_random_uuid(),
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'email',
  jsonb_build_object(
    'sub', '11111111-1111-4111-8111-111111111111',
    'email', 'demo.contributor@ontrack.local',
    'email_verified', true
  ),
  now(),
  now(),
  now()
);

-- ---------------------------------------------------------------------------
-- Demo project, with the demo user as a contributor
-- ---------------------------------------------------------------------------

insert into public.projects (id, name, invite_code, created_by)
values (
  '22222222-2222-4222-8222-222222222222',
  'Demo Project',
  'DEMO-2026',
  '11111111-1111-4111-8111-111111111111'
);

insert into public.memberships (project_id, user_id, role, planned_hours)
values (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'contributor',
  40
);

-- ---------------------------------------------------------------------------
-- Sample entries on different dates, so "newest first" is visible
-- ---------------------------------------------------------------------------

insert into public.entries (
  project_id, author_id, entry_date, hours, type, details, link,
  attendees, decisions, action_items
)
values
  (
    '22222222-2222-4222-8222-222222222222',
    '11111111-1111-4111-8111-111111111111',
    '2026-11-10', 1.00, 'meeting',
    'Kickoff meeting to agree on scope.',
    null,
    'Demo Contributor, teammate',
    'Use Supabase for the database and auth.',
    'Draft the schema before Friday.'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '11111111-1111-4111-8111-111111111111',
    '2026-11-12', 2.50, 'work',
    'Wrote the initial schema migration.',
    'https://github.com/blouyakis/on-track/pull/6',
    null, null, null
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '11111111-1111-4111-8111-111111111111',
    '2026-11-14', 0.50, 'admin',
    'Set up the project board.',
    null,
    null, null, null
  );

-- ---------------------------------------------------------------------------
-- Demo overseer, for the overseer dashboard
-- ---------------------------------------------------------------------------
--
-- Same LOCAL-ONLY rules as the demo contributor above: these credentials
-- exist only in a database built from this file. Never run this file
-- against a hosted project.

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new
)
values (
  '00000000-0000-0000-0000-000000000000',
  '33333333-3333-4333-8333-333333333333',
  'authenticated',
  'authenticated',
  'demo.overseer@ontrack.local',
  extensions.crypt('ontrack-local-demo', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{"name": "Demo Overseer"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

insert into auth.identities (
  id,
  user_id,
  provider_id,
  provider,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  gen_random_uuid(),
  '33333333-3333-4333-8333-333333333333',
  '33333333-3333-4333-8333-333333333333',
  'email',
  jsonb_build_object(
    'sub', '33333333-3333-4333-8333-333333333333',
    'email', 'demo.overseer@ontrack.local',
    'email_verified', true
  ),
  now(),
  now(),
  now()
);

-- ---------------------------------------------------------------------------
-- Overseen demo project: the demo overseer oversees it, and the demo
-- contributor is its one contributor, with no planned hours yet
-- ---------------------------------------------------------------------------

insert into public.projects (id, name, invite_code, created_by)
values (
  '44444444-4444-4444-8444-444444444444',
  'Overseen Demo Project',
  'DEMO-OVSR',
  '33333333-3333-4333-8333-333333333333'
);

insert into public.memberships (project_id, user_id, role, planned_hours)
values
  (
    '44444444-4444-4444-8444-444444444444',
    '33333333-3333-4333-8333-333333333333',
    'overseer',
    null
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    'contributor',
    null
  );

-- 4 hours in all, so the dashboard's numbers are known: no end-to-end test
-- adds entries to this project.
insert into public.entries (
  project_id, author_id, entry_date, hours, type, details, link,
  attendees, decisions, action_items
)
values
  (
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    '2026-11-16', 3.00, 'work',
    'Built the first version of the report page.',
    null,
    null, null, null
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    '2026-11-17', 1.00, 'meeting',
    'Weekly check-in with the overseer.',
    null,
    'Demo Contributor, Demo Overseer',
    'Keep the report to one page.',
    'Share a draft by Friday.'
  );

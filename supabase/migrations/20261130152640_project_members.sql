-- Who is on a project.
--
-- The project log shows who logged each entry and can be filtered by
-- contributor. The only name the app has for a user is the email address in
-- auth.users, which the API roles cannot read, so the members of a project
-- are read through the function below. It runs as its owner, and gives rows
-- only to a caller who is a member of the project.
--
-- Members of a project therefore see each other's email addresses. Nobody
-- else sees them: a user with no membership in a project gets no data from
-- it (PRD, Visibility).
--
-- Server code checks the same rule through src/lib/visibility.ts before it
-- calls this.

-- Returns one row per member of the project, ordered by email. A caller who
-- is not a member gets no rows, and so does a project that does not exist.
create function public.project_members(p_project_id uuid)
returns table (user_id uuid, email text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, m.role
  from public.memberships m
  join auth.users u on u.id = m.user_id
  where m.project_id = p_project_id
    and private.project_role(p_project_id) is not null
  order by u.email, m.user_id
$$;

-- New functions in the public schema can be run by every API role unless
-- that is taken away. Signed-out visitors do not get this one.
revoke all on function public.project_members(uuid) from public, anon;
grant execute on function public.project_members(uuid) to authenticated;

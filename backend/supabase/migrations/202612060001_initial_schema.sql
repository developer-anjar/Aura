create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text,
  role text not null default 'member',
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  assigned_to uuid references public.profiles(id) on delete set null,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'completed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks
  add column if not exists project_id uuid references public.projects(id) on delete cascade,
  add column if not exists description text not null default '',
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists status text not null default 'todo',
  add column if not exists priority text not null default 'medium',
  add column if not exists due_date date,
  add column if not exists created_by uuid references public.profiles(id) on delete restrict,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_owner_id_idx on public.projects(owner_id);
create index if not exists project_members_user_id_idx on public.project_members(user_id);
create index if not exists tasks_project_status_idx on public.tasks(project_id, status);
create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_due_date_idx on public.tasks(due_date) where due_date is not null;
create index if not exists activity_logs_project_created_idx on public.activity_logs(project_id, created_at desc);

create or replace function public.validate_task_assignee_project_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.assigned_to is not null
    and not exists (
      select 1
      from public.project_members pm
      where pm.project_id = new.project_id and pm.user_id = new.assigned_to
    )
    and not exists (
      select 1
      from public.projects p
      where p.id = new.project_id and p.owner_id = new.assigned_to
    )
  then
    raise exception 'Assignee must be a member of this project'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists tasks_assignee_must_be_project_member on public.tasks;
create trigger tasks_assignee_must_be_project_member
  before insert or update of project_id, assigned_to on public.tasks
  for each row execute procedure public.validate_task_assignee_project_member();

create or replace function public.user_can_access_project(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project_id and p.owner_id = auth.uid()
  ) or exists (
    select 1 from public.project_members pm
    where pm.project_id = target_project_id and pm.user_id = auth.uid()
  );
$$;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email,
        name = coalesce(nullif(excluded.name, ''), public.profiles.name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute procedure public.create_profile_for_auth_user();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists "profiles visible to project peers" on public.profiles;
create policy "profiles visible to project peers"
  on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.project_members mine
      join public.project_members theirs on theirs.project_id = mine.project_id
      where mine.user_id = auth.uid() and theirs.user_id = profiles.id
    )
    or exists (
      select 1 from public.projects p
      where p.owner_id = auth.uid()
        and exists (select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = profiles.id)
    )
  );

drop policy if exists "projects visible to members" on public.projects;
create policy "projects visible to members"
  on public.projects for select to authenticated
  using (public.user_can_access_project(id));
drop policy if exists "users create owned projects" on public.projects;
create policy "users create owned projects"
  on public.projects for insert to authenticated
  with check (owner_id = auth.uid());
drop policy if exists "owners update projects" on public.projects;
create policy "owners update projects"
  on public.projects for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "project members visible to project peers" on public.project_members;
create policy "project members visible to project peers"
  on public.project_members for select to authenticated
  using (user_id = auth.uid() or public.user_can_access_project(project_id));

drop policy if exists "tasks visible to project members" on public.tasks;
create policy "tasks visible to project members"
  on public.tasks for select to authenticated
  using (public.user_can_access_project(project_id));
drop policy if exists "members create project tasks" on public.tasks;
create policy "members create project tasks"
  on public.tasks for insert to authenticated
  with check (public.user_can_access_project(project_id) and created_by = auth.uid());
drop policy if exists "members update project tasks" on public.tasks;
create policy "members update project tasks"
  on public.tasks for update to authenticated
  using (public.user_can_access_project(project_id))
  with check (public.user_can_access_project(project_id));
drop policy if exists "activity visible to project members" on public.activity_logs;
create policy "activity visible to project members"
  on public.activity_logs for select to authenticated
  using (public.user_can_access_project(project_id));
drop policy if exists "members log project activity" on public.activity_logs;
create policy "members log project activity"
  on public.activity_logs for insert to authenticated
  with check (user_id = auth.uid() and public.user_can_access_project(project_id));

revoke all on public.profiles, public.projects, public.project_members, public.tasks, public.activity_logs from anon;
grant select on public.profiles, public.projects, public.project_members, public.tasks, public.activity_logs to authenticated;
grant insert, update on public.projects, public.tasks to authenticated;
grant insert on public.activity_logs to authenticated;
revoke all on function public.user_can_access_project(uuid) from public, anon;
grant execute on function public.user_can_access_project(uuid) to authenticated, service_role;

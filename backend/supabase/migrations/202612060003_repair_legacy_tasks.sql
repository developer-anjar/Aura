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

update public.tasks
set description = coalesce(description, ''),
    status = coalesce(status, 'todo'),
    priority = coalesce(priority, 'medium'),
    created_at = coalesce(created_at, now()),
    updated_at = coalesce(updated_at, created_at, now());

alter table public.tasks
  alter column description set default '',
  alter column description set not null,
  alter column status set default 'todo',
  alter column status set not null,
  alter column priority set default 'medium',
  alter column priority set not null,
  alter column created_at set default now(),
  alter column created_at set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tasks'
      and column_name = 'project_name' and is_nullable = 'NO'
  ) then
    execute 'alter table public.tasks alter column project_name drop not null';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tasks'
      and column_name = 'assignee' and is_nullable = 'NO'
  ) then
    execute 'alter table public.tasks alter column assignee drop not null';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tasks'
      and column_name = 'project_name'
  ) then
    execute $migration$
      with candidates as (
        select t.id, p.id as project_id,
               count(*) over (partition by t.id) as matching_projects
        from public.tasks t
        join public.projects p
          on p.name = nullif(btrim(t.project_name), '')
        where t.project_id is null
      )
      update public.tasks t
      set project_id = candidates.project_id
      from candidates
      where t.id = candidates.id
        and candidates.matching_projects = 1
    $migration$;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.tasks'::regclass
      and conname = 'tasks_project_id_fkey'
  ) then
    alter table public.tasks
      add constraint tasks_project_id_fkey
      foreign key (project_id) references public.projects(id)
      on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.tasks'::regclass
      and conname = 'tasks_assigned_to_fkey'
  ) then
    alter table public.tasks
      add constraint tasks_assigned_to_fkey
      foreign key (assigned_to) references public.profiles(id)
      on delete set null not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.tasks'::regclass
      and conname = 'tasks_created_by_fkey'
  ) then
    alter table public.tasks
      add constraint tasks_created_by_fkey
      foreign key (created_by) references public.profiles(id)
      on delete restrict not valid;
  end if;
end;
$$;

create index if not exists tasks_project_status_idx
  on public.tasks(project_id, status);
create index if not exists tasks_assigned_to_idx
  on public.tasks(assigned_to);
create index if not exists tasks_due_date_idx
  on public.tasks(due_date) where due_date is not null;

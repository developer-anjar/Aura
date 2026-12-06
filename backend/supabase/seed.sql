insert into public.profiles (id, name, email)
select
  u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'name', ''), split_part(coalesce(u.email, ''), '@', 1)),
  u.email
from auth.users u
on conflict (id) do nothing;

update public.profiles
set
  name = case email
    when 'anjar@auraops.dev' then 'Anjar Alam'
    when 'atharv@auraops.dev' then 'Atharv Bhoyar'
    when 'srushti@auraops.dev' then 'Srushti Ghule'
    when 'aakanksha@auraops.dev' then 'Aakanksha'
  end,
  role = case email
    when 'anjar@auraops.dev' then 'Team Lead'
    when 'atharv@auraops.dev' then 'Frontend Developer'
    when 'srushti@auraops.dev' then 'Backend Developer'
    when 'aakanksha@auraops.dev' then 'Social Media Marketing'
  end
where email in (
  'anjar@auraops.dev',
  'atharv@auraops.dev',
  'srushti@auraops.dev',
  'aakanksha@auraops.dev'
);

insert into public.projects (name, description, owner_id)
select sample.name, sample.description, (select p.id from public.profiles p order by p.created_at, p.id limit 1)
from (values
  ('KernBuild Website', 'Marketing and product showcase website with lead capture workflows.'),
  ('GenXCode Event', 'Digital portal, registration flow, schedule, and sponsor showcase for the team event.'),
  ('InternConnect v2', 'Internship cohort tracking, mentor workflows, and placement reporting.'),
  ('AURA AI Agent', 'AI-powered operations workspace for project status, tasks, and reporting.')
) as sample(name, description)
where exists (select 1 from public.profiles)
on conflict (name) do nothing;

insert into public.project_members (project_id, user_id, role)
select p.id, profile.id, case when p.owner_id = profile.id then 'owner' else 'member' end
from public.projects p
cross join public.profiles profile
where p.name in ('KernBuild Website', 'GenXCode Event', 'InternConnect v2', 'AURA AI Agent')
on conflict (project_id, user_id) do nothing;

with sample_tasks(project_name, title, description, status, priority, due_date, assignee_index) as (
  values
    ('KernBuild Website', 'Finalize responsive landing page', 'Verify hero layout, breakpoints, and lead capture on mobile and desktop.', 'in_progress', 'high', current_date + 2, 0),
    ('KernBuild Website', 'Review SEO and metadata', 'Confirm page titles, metadata, sitemap, and preview cards before launch.', 'todo', 'medium', current_date + 4, 1),
    ('KernBuild Website', 'Run production smoke tests', 'Check core navigation, contact form, and production delivery.', 'review', 'high', current_date + 5, 2),
    ('GenXCode Event', 'Build team registration stepper', 'Complete validated multi-step team registration and ticket preview.', 'in_progress', 'high', current_date + 3, 1),
    ('GenXCode Event', 'Publish event schedule', 'Finalize session times, rooms, and speaker details for the public schedule.', 'todo', 'medium', current_date + 6, 2),
    ('GenXCode Event', 'Review sponsor showcase', 'Verify sponsor logos, links, and display order.', 'review', 'medium', current_date + 4, 3),
    ('InternConnect v2', 'Integrate matching API', 'Connect internship matching endpoints and verify response validation.', 'in_progress', 'high', current_date + 2, 2),
    ('InternConnect v2', 'Test mentor evaluation workflow', 'Validate mentor review, score submission, and cohort reporting.', 'completed', 'medium', current_date - 1, 0),
    ('InternConnect v2', 'Prepare placement export', 'Generate and verify the end-of-cohort placement export.', 'todo', 'low', current_date + 7, 1),
    ('AURA AI Agent', 'Implement bounded tool orchestration', 'Validate model tool calls and enforce per-request execution limits.', 'in_progress', 'high', current_date + 2, 0),
    ('AURA AI Agent', 'Add project-level access checks', 'Test authorization across project, task, and report operations.', 'todo', 'high', current_date + 3, 2),
    ('AURA AI Agent', 'Review operations report metrics', 'Compare report totals against stored task records.', 'completed', 'medium', current_date - 1, 3)
)
insert into public.tasks (
  project_id, title, description, status, priority, due_date, assigned_to, created_by
)
select
  project.id,
  sample.title,
  sample.description,
  sample.status,
  sample.priority,
  sample.due_date,
  coalesce(
    (
      select member.id
      from public.profiles member
      where member.email = case sample.assignee_index
        when 0 then 'anjar@auraops.dev'
        when 1 then 'atharv@auraops.dev'
        when 2 then 'srushti@auraops.dev'
        else 'aakanksha@auraops.dev'
      end
      limit 1
    ),
    (select fallback.id from public.profiles fallback order by fallback.created_at, fallback.id limit 1)
  ) as assigned_to,
  project.owner_id
from sample_tasks sample
join public.projects project on project.name = sample.project_name
where not exists (
  select 1 from public.tasks existing
  where existing.project_id = project.id and existing.title = sample.title
);

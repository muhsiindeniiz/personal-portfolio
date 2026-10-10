-- Frontend mentorship applications submitted from /frontend-mentor-application.
-- Inserts happen server-side with the service-role/secret key only.

create table if not exists public.mentorship_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 2 and 100),
  linkedin_url text not null unique
    check (char_length(linkedin_url) <= 200),
  frontend_level text not null
    check (frontend_level in ('beginner', 'html_css_js', 'learning_react', 'react_projects')),
  weekly_hours text not null
    check (weekly_hours in ('3-5', '5-10', '10-15', '15+')),
  frontend_goal text not null
    check (char_length(btrim(frontend_goal)) between 1 and 1000),
  motivation text not null
    check (char_length(btrim(motivation)) between 1 and 1500),
  six_month_goal text not null
    check (char_length(btrim(six_month_goal)) between 1 and 1000),
  schedule_obstacles text not null
    check (char_length(btrim(schedule_obstacles)) between 1 and 1000),
  commitment_accepted boolean not null check (commitment_accepted),
  created_at timestamptz not null default now()
);

create index if not exists mentorship_applications_created_at_idx
  on public.mentorship_applications (created_at desc);

-- RLS on with no policies: the public anon/authenticated roles can neither
-- read nor write. The service role bypasses RLS.
alter table public.mentorship_applications enable row level security;
revoke all on table public.mentorship_applications from anon, authenticated;

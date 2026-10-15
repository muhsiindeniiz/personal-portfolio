-- Likes and comments on published blog posts. Readers don't sign in: each
-- browser gets a random `visitor_id` cookie, and the primary key below allows
-- one like per visitor per post. Reads and writes happen server-side with the
-- service-role/secret key only, like blog_posts.

create table if not exists public.blog_post_likes (
  post_id uuid not null references public.blog_posts (id) on delete cascade,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (post_id, visitor_id)
);

create table if not exists public.blog_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts (id) on delete cascade,
  visitor_id uuid not null,
  author_name text not null
    check (char_length(btrim(author_name)) between 1 and 60),
  body text not null
    check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists blog_post_comments_post_idx
  on public.blog_post_comments (post_id, created_at);

-- One row per liked post, so the app reads a count without fetching every like.
create or replace view public.blog_post_like_counts
  with (security_invoker = true)
as
  select post_id, count(*)::int as likes
  from public.blog_post_likes
  group by post_id;

-- RLS on with no policies: the public anon/authenticated roles can neither
-- read nor write. The service role bypasses RLS.
alter table public.blog_post_likes enable row level security;
alter table public.blog_post_comments enable row level security;
revoke all on table public.blog_post_likes from anon, authenticated;
revoke all on table public.blog_post_comments from anon, authenticated;
revoke all on table public.blog_post_like_counts from anon, authenticated;

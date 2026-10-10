-- Blog posts managed from /admin/posts and rendered on /blog.
-- Reads and writes happen server-side with the service-role/secret key only.
-- `content` is a Tiptap (ProseMirror) JSON document; the app validates it
-- against a whitelist of node and mark types before storing or rendering.

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 1 and 80),
  title text not null
    check (char_length(btrim(title)) between 1 and 120),
  description text not null default ''
    check (char_length(description) <= 200),
  content jsonb not null
    check (jsonb_typeof(content) = 'object' and content ->> 'type' = 'doc'),
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);

create index if not exists blog_posts_published_idx
  on public.blog_posts (published_at desc)
  where status = 'published';

create or replace function public.blog_posts_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists blog_posts_touch_updated_at on public.blog_posts;
create trigger blog_posts_touch_updated_at
  before update on public.blog_posts
  for each row execute function public.blog_posts_touch_updated_at();

-- RLS on with no policies: the public anon/authenticated roles can neither
-- read nor write. The service role bypasses RLS.
alter table public.blog_posts enable row level security;
revoke all on table public.blog_posts from anon, authenticated;

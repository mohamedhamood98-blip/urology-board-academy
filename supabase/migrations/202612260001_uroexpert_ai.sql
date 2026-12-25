begin;
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
set local search_path = public, extensions;

-- Only explicitly licensed, scientifically reviewed excerpts enter the retrieval collection.
create table if not exists public.uroexpert_ai_references (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 240),
 source_url text not null check (source_url ~ '^https://'),
 publication_date date not null,
 excerpt text not null check (char_length(excerpt) between 40 and 10000),
 authorization_note text not null check (char_length(authorization_note) between 10 and 1000),
 reviewed_by uuid not null references auth.users(id),
 reviewed_at timestamptz not null default now(),
 active boolean not null default true,
 embedding vector(1536) not null
);
create table if not exists public.uroexpert_ai_jobs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 question_id uuid,
 kind text not null check(kind in ('explain','practice')),
 locale text not null check(locale in ('ar','en')),
 state text not null default 'generating' check(state in ('generating','pending','approved','rejected','failed')),
 result jsonb,
 sources jsonb not null default '[]'::jsonb,
 review_note text,
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists uroexpert_ai_jobs_user_created_idx on public.uroexpert_ai_jobs(user_id,created_at desc);
create index if not exists uroexpert_ai_jobs_review_idx on public.uroexpert_ai_jobs(state,created_at);
create table if not exists public.uroexpert_ai_usage (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index if not exists uroexpert_ai_usage_time_idx on public.uroexpert_ai_usage(created_at,user_id);
alter table public.uroexpert_ai_references enable row level security;
alter table public.uroexpert_ai_jobs enable row level security;
alter table public.uroexpert_ai_usage enable row level security;
-- The Edge Function verifies users and applies ownership/reviewer checks; no client access.
revoke all on public.uroexpert_ai_references,public.uroexpert_ai_jobs,public.uroexpert_ai_usage from anon,authenticated;
grant select,insert,update on public.uroexpert_ai_references,public.uroexpert_ai_jobs to service_role;
grant select,insert on public.uroexpert_ai_usage to service_role;
grant usage,select on sequence public.uroexpert_ai_usage_id_seq to service_role;

create or replace function public.uroexpert_ai_reserve(p_user uuid)
returns boolean language plpgsql security invoker set search_path = public as $$
declare day_start timestamptz := date_trunc('day',now() at time zone 'UTC') at time zone 'UTC';
begin
 perform pg_advisory_xact_lock(710026001);
 if (select count(*) from public.uroexpert_ai_usage where created_at>=day_start)>=100 or
    (select count(*) from public.uroexpert_ai_usage where created_at>=day_start and user_id=p_user)>=12 then
  return false;
 end if;
 insert into public.uroexpert_ai_usage(user_id) values(p_user);
 return true;
end $$;
revoke all on function public.uroexpert_ai_reserve(uuid) from public,anon,authenticated;
grant execute on function public.uroexpert_ai_reserve(uuid) to service_role;

create or replace function public.uroexpert_ai_match(p_embedding vector(1536))
returns table(id uuid,title text,source_url text,publication_date date,excerpt text,reviewed_at timestamptz,similarity double precision)
language sql stable security invoker set search_path = public, extensions as $$
 select r.id,r.title,r.source_url,r.publication_date,r.excerpt,r.reviewed_at,
        1-(r.embedding <=> p_embedding) as similarity
 from public.uroexpert_ai_references r
 where r.active and 1-(r.embedding <=> p_embedding)>=0.25
 order by r.embedding <=> p_embedding limit 5
$$;
revoke all on function public.uroexpert_ai_match(vector) from public,anon,authenticated;
grant execute on function public.uroexpert_ai_match(vector) to service_role;
commit;

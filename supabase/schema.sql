-- ============================================================================
-- VUX AI Studio — Supabase schema
-- ----------------------------------------------------------------------------
-- HOW TO USE
--   1. Open your Supabase project -> SQL Editor -> New query.
--   2. Paste this WHOLE file and press Run.
--   3. Safe to run more than once (idempotent). It will not delete user data.
-- ============================================================================

create extension if not exists "vector";
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    username text unique,
    display_name text,
    avatar_url text,
    created_at timestamptz default now()
);

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null,
    description text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create table if not exists public.conversations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    title text,
    model text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create table if not exists public.messages (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null references public.conversations(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    role text not null check (role in ('user', 'assistant', 'system', 'tool')),
    content text,
    model text,
    input_tokens integer,
    output_tokens integer,
    created_at timestamptz default now()
);

create table if not exists public.files (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    filename text not null,
    storage_path text not null,
    mime_type text not null,
    size_bytes bigint not null,
    created_at timestamptz default now()
);

create table if not exists public.generations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    conversation_id uuid references public.conversations(id) on delete set null,
    generation_type text not null,
    model text not null,
    prompt text,
    output_path text,
    status text not null default 'completed',
    created_at timestamptz default now()
);

create table if not exists public.usage (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    provider text not null,
    model text not null,
    request_type text not null,
    input_tokens integer default 0,
    output_tokens integer default 0,
    created_at timestamptz default now()
);

create table if not exists public.embeddings (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    file_id uuid references public.files(id) on delete cascade,
    content text not null,
    embedding vector(1536),
    created_at timestamptz default now()
);

-- Helpful indexes for the queries the app makes most often.
create index if not exists projects_user_id_idx on public.projects(user_id);
create index if not exists conversations_user_id_idx on public.conversations(user_id);
create index if not exists conversations_project_id_idx on public.conversations(project_id);
create index if not exists messages_conversation_id_idx on public.messages(conversation_id);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists files_user_id_idx on public.files(user_id);
create index if not exists generations_user_id_idx on public.generations(user_id);
create index if not exists usage_user_id_idx on public.usage(user_id);
create index if not exists embeddings_user_id_idx on public.embeddings(user_id);

-- ----------------------------------------------------------------------------
-- updated_at maintenance
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists set_conversations_updated_at on public.conversations;
create trigger set_conversations_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Auto-create a profile row when a user signs up (email, Google, GitHub).
-- Without this trigger, auth.users has users but public.profiles stays empty.
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, display_name, avatar_url)
    values (
        new.id,
        coalesce(
            new.raw_user_meta_data->>'full_name',
            new.raw_user_meta_data->>'name',
            new.raw_user_meta_data->>'user_name',
            null
        ),
        new.raw_user_meta_data->>'avatar_url'
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Backfill profiles for users that signed up before the trigger existed.
insert into public.profiles (id, display_name, avatar_url)
select
    u.id,
    coalesce(
        u.raw_user_meta_data->>'full_name',
        u.raw_user_meta_data->>'name',
        u.raw_user_meta_data->>'user_name'
    ),
    u.raw_user_meta_data->>'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.files enable row level security;
alter table public.generations enable row level security;
alter table public.usage enable row level security;
alter table public.embeddings enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles for select
using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles for insert
with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- projects -------------------------------------------------------------------
drop policy if exists "Users can view own projects" on public.projects;
create policy "Users can view own projects"
on public.projects for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own projects" on public.projects;
create policy "Users can create own projects"
on public.projects for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own projects" on public.projects;
create policy "Users can update own projects"
on public.projects for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can delete own projects"
on public.projects for delete
using (auth.uid() = user_id);

-- conversations --------------------------------------------------------------
drop policy if exists "Users can view own conversations" on public.conversations;
create policy "Users can view own conversations"
on public.conversations for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own conversations" on public.conversations;
create policy "Users can create own conversations"
on public.conversations for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own conversations" on public.conversations;
create policy "Users can update own conversations"
on public.conversations for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own conversations" on public.conversations;
create policy "Users can delete own conversations"
on public.conversations for delete
using (auth.uid() = user_id);

-- messages -------------------------------------------------------------------
drop policy if exists "Users can view own messages" on public.messages;
create policy "Users can view own messages"
on public.messages for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own messages" on public.messages;
create policy "Users can create own messages"
on public.messages for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own messages" on public.messages;
create policy "Users can delete own messages"
on public.messages for delete
using (auth.uid() = user_id);

-- files ----------------------------------------------------------------------
drop policy if exists "Users can view own files" on public.files;
create policy "Users can view own files"
on public.files for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own files" on public.files;
create policy "Users can create own files"
on public.files for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own files" on public.files;
create policy "Users can delete own files"
on public.files for delete
using (auth.uid() = user_id);

-- generations ----------------------------------------------------------------
drop policy if exists "Users can view own generations" on public.generations;
create policy "Users can view own generations"
on public.generations for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own generations" on public.generations;
create policy "Users can create own generations"
on public.generations for insert
with check (auth.uid() = user_id);

-- usage ----------------------------------------------------------------------
drop policy if exists "Users can view own usage" on public.usage;
create policy "Users can view own usage"
on public.usage for select
using (auth.uid() = user_id);

-- embeddings -----------------------------------------------------------------
drop policy if exists "Users can view own embeddings" on public.embeddings;
create policy "Users can view own embeddings"
on public.embeddings for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own embeddings" on public.embeddings;
create policy "Users can create own embeddings"
on public.embeddings for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own embeddings" on public.embeddings;
create policy "Users can delete own embeddings"
on public.embeddings for delete
using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Grants. RLS still limits every row to its owner; these grants just let the
-- authenticated role reach the tables at all.
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ----------------------------------------------------------------------------
-- Done. Verify with:
--   select table_name from information_schema.tables
--   where table_schema = 'public' order by table_name;
-- Expected: conversations, embeddings, files, generations, messages,
--           profiles, projects, usage
-- ----------------------------------------------------------------------------

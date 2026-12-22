create table if not exists public.resumes (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists resumes_user_updated_idx
  on public.resumes (user_id, updated_at desc);

alter table public.resumes enable row level security;

grant select, insert, update, delete on public.resumes to authenticated;

drop policy if exists "Users can read their own resumes" on public.resumes;
create policy "Users can read their own resumes"
  on public.resumes for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own resumes" on public.resumes;
create policy "Users can create their own resumes"
  on public.resumes for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own resumes" on public.resumes;
create policy "Users can update their own resumes"
  on public.resumes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own resumes" on public.resumes;
create policy "Users can delete their own resumes"
  on public.resumes for delete to authenticated
  using ((select auth.uid()) = user_id);

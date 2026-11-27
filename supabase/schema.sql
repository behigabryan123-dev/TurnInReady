-- Run this in the Supabase SQL Editor before deploying.
-- One row per assignment; the full assignment (including checklist and pre-flight
-- checks) is stored in `data`. RLS keeps each row private to its owner.

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;

create index if not exists assignments_user_id_created_at_idx
  on public.assignments (user_id, created_at desc);

alter table public.assignments enable row level security;

drop policy if exists "Users can view their own assignments" on public.assignments;
create policy "Users can view their own assignments"
  on public.assignments for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own assignments" on public.assignments;
create policy "Users can insert their own assignments"
  on public.assignments for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own assignments" on public.assignments;
create policy "Users can update their own assignments"
  on public.assignments for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own assignments" on public.assignments;
create policy "Users can delete their own assignments"
  on public.assignments for delete
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

-- One row per accepted file-extraction request. Clients never touch this table
-- directly; consume_upload_quota() checks the caps and inserts atomically.
create table if not exists public.upload_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists upload_usage_created_at_idx
  on public.upload_usage (created_at desc);

create index if not exists upload_usage_user_created_at_idx
  on public.upload_usage (user_id, created_at desc);

alter table public.upload_usage enable row level security;

create or replace function public.consume_upload_quota(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_count integer;
  v_global_count integer;
  v_recent_count integer;
begin
  if p_user_id is null or p_user_id <> auth.uid() then
    raise exception 'Not authorized';
  end if;

  -- Serialize count + insert so concurrent requests cannot exceed the caps.
  lock table public.upload_usage in exclusive mode;

  delete from public.upload_usage where created_at < now() - interval '1 day';

  select count(*) into v_user_count
    from public.upload_usage
   where user_id = p_user_id and created_at >= now() - interval '1 day';

  select count(*) into v_global_count
    from public.upload_usage
   where created_at >= now() - interval '1 day';

  select count(*) into v_recent_count
    from public.upload_usage
   where created_at >= now() - interval '1 minute';

  if v_recent_count >= 2 then
    return jsonb_build_object('allowed', false, 'reason', 'rate', 'retryAfterSeconds', 60);
  end if;

  if v_user_count >= 3 then
    return jsonb_build_object('allowed', false, 'reason', 'user', 'retryAfterSeconds', 86400);
  end if;

  if v_global_count >= 20 then
    return jsonb_build_object('allowed', false, 'reason', 'global', 'retryAfterSeconds', 86400);
  end if;

  insert into public.upload_usage (user_id) values (p_user_id);

  return jsonb_build_object(
    'allowed', true,
    'remaining', 3 - v_user_count - 1,
    'globalRemaining', 20 - v_global_count - 1
  );
end;
$$;

revoke all on function public.consume_upload_quota(uuid) from public;
grant execute on function public.consume_upload_quota(uuid) to authenticated;

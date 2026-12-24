-- The Sage (docs/AI_ADVISOR_SETUP.md): a per-user daily request count for the "ai" Edge Function.
-- Only counts are kept: no prompts, answers or item names. Safe to run more than once.

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);

-- Nobody reads or writes this table from the app; only the Edge Function (service role) does.
alter table public.ai_usage enable row level security;

-- Take one request from today's allowance: the new count, or null when the limit is reached.
create or replace function public.ai_use(p_user uuid, p_limit int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  insert into public.ai_usage as u (user_id, day, count)
  values (p_user, current_date, 1)
  on conflict (user_id, day) do update set count = u.count + 1
  where u.count < p_limit
  returning u.count into n;
  return n;
end;
$$;

revoke execute on function public.ai_use(uuid, int) from public, anon, authenticated;

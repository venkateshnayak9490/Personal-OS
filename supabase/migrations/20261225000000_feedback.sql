-- Feedback people send from the app (the Feedback page's Send button). Anyone using the app can send;
-- only the app's owner can read or delete it. Run in Supabase > SQL Editor. Safe to run more than once.

create table if not exists public.app_feedback (
  id uuid primary key,
  user_id uuid references auth.users (id) on delete set null,
  name text check (char_length(name) <= 80),
  about text not null check (char_length(about) between 1 and 200),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

-- Who the owner is. No access from the app at all: only is_app_owner() below looks here.
create table if not exists public.app_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.app_owners enable row level security;
revoke all on public.app_owners from anon, authenticated;

create or replace function public.is_app_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.app_owners where user_id = auth.uid());
$$;
revoke execute on function public.is_app_owner() from public;
grant execute on function public.is_app_owner() to anon, authenticated;

-- The server decides who sent it and when. People can send without an account, so a daily limit
-- keeps a flood from filling the free database.
create or replace function public.app_feedback_stamp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.app_feedback where created_at > now() - interval '1 day') >= 300 then
    raise exception 'Too much feedback today. Try again tomorrow.';
  end if;
  new.user_id := auth.uid();
  new.created_at := now();
  return new;
end;
$$;
revoke execute on function public.app_feedback_stamp() from public, anon, authenticated;

drop trigger if exists app_feedback_stamp on public.app_feedback;
create trigger app_feedback_stamp
  before insert on public.app_feedback
  for each row execute function public.app_feedback_stamp();

alter table public.app_feedback enable row level security;

drop policy if exists app_feedback_send on public.app_feedback;
create policy app_feedback_send on public.app_feedback
  for insert to anon, authenticated with check (true);

drop policy if exists app_feedback_owner_read on public.app_feedback;
create policy app_feedback_owner_read on public.app_feedback
  for select to authenticated using ((select public.is_app_owner()));

drop policy if exists app_feedback_owner_delete on public.app_feedback;
create policy app_feedback_owner_delete on public.app_feedback
  for delete to authenticated using ((select public.is_app_owner()));

revoke all on public.app_feedback from anon, authenticated;
grant insert (id, name, about, body) on public.app_feedback to anon, authenticated;
grant select, delete on public.app_feedback to authenticated;

-- The owner is the first account made in this project. The result shows which one: check it's yours.
insert into public.app_owners (user_id)
select id from auth.users
where not exists (select 1 from public.app_owners)
order by created_at
limit 1;

select u.email as owner from public.app_owners o join auth.users u on u.id = o.user_id;

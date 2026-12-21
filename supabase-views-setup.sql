-- Chạy đoạn SQL này trong Supabase -> SQL Editor -> New query -> Run
-- để bật đếm lượt xem cho trang #/thong-ke

create table if not exists public.post_views (
  post_id text primary key check (char_length(trim(post_id)) between 1 and 120),
  views integer not null default 0 check (views >= 0),
  updated_at timestamptz not null default now()
);

alter table public.post_views enable row level security;

drop policy if exists "Cho phep doc luot xem" on public.post_views;
create policy "Cho phep doc luot xem"
  on public.post_views
  for select
  to anon, authenticated
  using (true);

create or replace function public.increment_view(p_post_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_views integer;
begin
  if p_post_id is null or char_length(trim(p_post_id)) = 0 or char_length(trim(p_post_id)) > 120 then
    raise exception 'Ma bai viet khong hop le';
  end if;

  insert into public.post_views (post_id, views, updated_at)
  values (trim(p_post_id), 1, now())
  on conflict (post_id) do update
    set views = public.post_views.views + 1,
        updated_at = now()
  returning views into new_views;

  return new_views;
end;
$$;

grant execute on function public.increment_view(text) to anon, authenticated;

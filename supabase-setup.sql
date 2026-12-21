-- Chạy đoạn SQL này trong Supabase -> SQL Editor -> New query -> Run

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id text not null check (char_length(trim(post_id)) between 1 and 120),
  author_name text not null check (char_length(trim(author_name)) between 1 and 40),
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_post_comments_post_id_created
  on public.post_comments (post_id, created_at asc);

alter table public.post_comments enable row level security;

drop policy if exists "Cho phep doc binh luan" on public.post_comments;
create policy "Cho phep doc binh luan"
  on public.post_comments
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Cho phep gui binh luan" on public.post_comments;
create policy "Cho phep gui binh luan"
  on public.post_comments
  for insert
  to anon, authenticated
  with check (
    char_length(trim(post_id)) between 1 and 120
    and char_length(trim(author_name)) between 1 and 40
    and char_length(trim(body)) between 1 and 1000
  );

-- Bảng lưu số lượt thả cảm xúc theo từng bài
create table if not exists public.post_reactions (
  post_id text not null check (char_length(trim(post_id)) between 1 and 120),
  reaction text not null check (reaction in ('thuong', 'dong-cam', 'cham')),
  count integer not null default 0 check (count >= 0),
  primary key (post_id, reaction)
);

alter table public.post_reactions enable row level security;

drop policy if exists "Cho phep doc luot cam xuc" on public.post_reactions;
create policy "Cho phep doc luot cam xuc"
  on public.post_reactions
  for select
  to anon, authenticated
  using (true);

-- Hàm tăng/giảm an toàn để khách không tự ghi đè số lượt tùy ý
create or replace function public.toggle_reaction(
  p_post_id text,
  p_reaction text,
  p_delta integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  if p_reaction not in ('thuong', 'dong-cam', 'cham') then
    raise exception 'Loai cam xuc khong hop le';
  end if;

  if p_delta not in (-1, 1) then
    raise exception 'Gia tri thay doi khong hop le';
  end if;

  insert into public.post_reactions (post_id, reaction, count)
  values (trim(p_post_id), p_reaction, greatest(p_delta, 0))
  on conflict (post_id, reaction) do update
    set count = greatest(public.post_reactions.count + p_delta, 0)
  returning count into new_count;

  return new_count;
end;
$$;

grant execute on function public.toggle_reaction(text, text, integer) to anon, authenticated;

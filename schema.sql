-- Jalankan di Supabase > SQL Editor. Satu baris per "key" data pengguna, dilindungi RLS.
create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 64),
  value jsonb check (pg_column_size(value) < 500000),
  deleted boolean not null default false,
  ts bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.records enable row level security;
revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;
create policy "records_select_own" on public.records for select to authenticated using (user_id = (select auth.uid()));
create policy "records_insert_own" on public.records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "records_update_own" on public.records for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "records_delete_own" on public.records for delete to authenticated using (user_id = (select auth.uid()));
-- Cegah data lama menimpa data yang lebih baru (konflik antar perangkat).
create or replace function public.records_guard() returns trigger language plpgsql as $$
begin
  if new.ts < old.ts then return null; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists records_guard on public.records;
create trigger records_guard before update on public.records for each row execute function public.records_guard();
-- Aktifkan realtime untuk tabel ini.
alter publication supabase_realtime add table public.records;

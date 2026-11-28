-- ============================================================
-- Pul hisobi — Supabase bazasini bir marta sozlash skripti
-- ============================================================
-- Supabase paneli -> SQL Editor -> New query -> bu skriptni yopishtiring -> Run.
-- Keyin Authentication -> Users -> Add user orqali IKKITA akkaunt yarating.
-- Har bir foydalanuvchi o'z emaili va paroli bilan saytga kiradi.
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tx_date date not null default current_date,
  amount numeric(12, 2) not null check (amount > 0),
  kind text not null check (kind in ('given', 'received')),
  note text not null default '',
  category text not null default 'boshqa',
  created_by uuid not null references auth.users(id) on delete cascade,
  author_email text not null default ''
);

-- Eski jadval bo'lsa, yangi ustunni qo'shamiz (xatoliksiz qayta ishga tushirish uchun).
alter table public.transactions add column if not exists author_email text not null default '';

create index if not exists transactions_tx_date_idx on public.transactions (tx_date desc);
create index if not exists transactions_created_by_idx on public.transactions (created_by);

alter table public.transactions enable row level security;

-- Ikkala foydalanuvchi ham umumiy jadvalni ko'radi (bitta haqiqiy manba).
drop policy if exists "Authenticated users can read transactions" on public.transactions;
create policy "Authenticated users can read transactions"
  on public.transactions for select
  to authenticated
  using (true);

-- Yozuv qo'shish: faqat o'z nomingizdan (created_by = auth.uid()).
drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions for insert
  to authenticated
  with check (auth.uid() = created_by);

-- Tahrirlash va o'chirish: faqat o'zingiz yozgan yozuvlarni.
drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions for update
  to authenticated
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions for delete
  to authenticated
  using (auth.uid() = created_by);

-- Tayyor! Endi config.js faylida URL va anon kalitni to'ldiring.

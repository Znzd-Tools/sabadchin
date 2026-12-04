-- Big one-off purchases (e.g. a video projector) live in the same table but are excluded from monthly maths.
alter table public.items
  add column if not exists kind text not null default 'regular' check (kind in ('regular','big')),
  add column if not exists url text,
  add column if not exists usd_price numeric check (usd_price is null or usd_price > 0);
create index if not exists items_family_kind on public.items(family_id, kind);

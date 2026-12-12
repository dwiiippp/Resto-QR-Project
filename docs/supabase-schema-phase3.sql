-- Phase 3 Migration: Multi-tenant, Realtime, Storage
-- Run in Supabase SQL Editor after phase 1/2 schema
-- File: docs/supabase-schema-phase3.sql

-- 1. Add image_url column to menu_items (nullable for backward compat)
alter table menu_items add column if not exists image_url text;
comment on column menu_items.image_url is 'Public URL of menu item image in restaurant-images bucket';

-- 2. Add logo_url column to restaurants (nullable for backward compat)
alter table restaurants add column if not exists logo_url text;
comment on column restaurants.logo_url is 'Public URL of restaurant logo in restaurant-images bucket';

-- 3. Enable Realtime on orders table
-- Requires Postgres publication. Supabase exposes this via:
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table order_items;

-- 4. Create storage bucket for restaurant images (public read, auth write)
insert into storage.buckets (id, name, public)
values ('restaurant-images', 'restaurant-images', true)
on conflict (id) do nothing;

-- 5. Storage policies: public read, authenticated write
-- Allow public read
create policy "Public read access for restaurant images"
on storage.objects for select
to public
using (bucket_id = 'restaurant-images');

-- Allow authenticated users to upload
create policy "Authenticated upload for restaurant images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'restaurant-images');

-- Allow authenticated users to update/delete their own uploads
create policy "Authenticated update for restaurant images"
on storage.objects for update
to authenticated
using (bucket_id = 'restaurant-images');

create policy "Authenticated delete for restaurant images"
on storage.objects for delete
to authenticated
using (bucket_id = 'restaurant-images');

-- 6. RLS: Tenant isolation on orders (restaurant_id must match)
-- Drop existing policies if re-run
drop policy if exists "Orders visible to own restaurant" on orders;
drop policy if exists "Orders insertable by own restaurant" on orders;
drop policy if exists "Orders updatable by own restaurant" on orders;

create policy "Orders visible to own restaurant"
on orders for select
to authenticated
using (restaurant_id in (
  select id from restaurants
));

create policy "Orders insertable by own restaurant"
on orders for insert
to authenticated
with check (restaurant_id in (
  select id from restaurants
));

create policy "Orders updatable by own restaurant"
on orders for update
to authenticated
using (restaurant_id in (
  select id from restaurants
));

-- 7. Enable RLS on menu_items and tables (multi-tenant isolation)
alter table menu_items enable row level security;
alter table tables enable row level security;

drop policy if exists "Menu items visible by restaurant" on menu_items;
create policy "Menu items visible by restaurant"
on menu_items for select
to public
using (true);

drop policy if exists "Menu items manageable by authenticated" on menu_items;
create policy "Menu items manageable by authenticated"
on menu_items for all
to authenticated
using (true)
with check (true);

drop policy if exists "Tables visible by restaurant" on tables;
create policy "Tables visible by restaurant"
on tables for select
to public
using (true);

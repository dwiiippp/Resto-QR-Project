-- Add image_url column to menu_items if not exists
alter table menu_items add column if not exists image_url text;

-- Create storage bucket for menu images
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

-- Set public access policy for menu-images bucket
create policy "Public Access"
on storage.objects for select
using (bucket_id = 'menu-images');

create policy "Authenticated users can upload"
on storage.objects for insert
with check (
  bucket_id = 'menu-images' 
  and auth.role() = 'authenticated'
);

create policy "Users can update their own uploads"
on storage.objects for update
using (bucket_id = 'menu-images')
with check (bucket_id = 'menu-images');

create policy "Users can delete their own uploads"
on storage.objects for delete
using (bucket_id = 'menu-images');

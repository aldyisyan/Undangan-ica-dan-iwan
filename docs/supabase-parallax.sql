-- Parallax layout no longer needs a separate Supabase table.
-- It is stored through the same JSON persistence layer as settings/wishes:
--   site/parallax.json  (inside the existing invite bucket)
--
-- So on free-plan Supabase, the only requirement is that the existing
-- invite bucket already has the same 4 storage policies used by the app.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invite',
  'invite',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm', 'application/json']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = greatest(storage.buckets.file_size_limit, excluded.file_size_limit),
  allowed_mime_types = excluded.allowed_mime_types;

create policy "allow_read_invite"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'invite');

create policy "allow_insert_invite"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'invite');

create policy "allow_update_invite"
  on storage.objects
  for update
  to anon
  using (bucket_id = 'invite')
  with check (bucket_id = 'invite');

create policy "allow_delete_invite"
  on storage.objects
  for delete
  to anon
  using (bucket_id = 'invite');

-- Optional cleanup if you previously created the SQL table manually:
-- drop table if exists public.parallax_assets;

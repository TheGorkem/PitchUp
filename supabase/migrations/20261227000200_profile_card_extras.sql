-- Oyuncu kartı: lakap, forma numarası ve profil fotoğrafı (avatars deposu, herkes okur, sahibi yazar).
alter table public.profiles
  add column nickname text check (char_length(nickname) between 1 and 20),
  add column shirt_number smallint check (shirt_number between 1 and 99);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Her kullanıcı yalnızca kendi klasörüne (avatars/<kullanıcı id>/...) yazar.
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

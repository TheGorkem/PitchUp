import { supabase } from '@/lib/supabase';
import type { ProfileInput } from '@/domain/profile';

export async function fetchMyProfile() {
  const { data: u, error: authError } = await supabase.auth.getUser();
  // Bağlantı hatası "profili yok" sayılmasın; yoksa çevrimdışı açılışta profil kurulumu çıkar.
  if (authError) throw authError;
  if (!u.user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', u.user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveMyProfile(p: ProfileInput) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('not_authenticated');
  const { error } = await supabase.from('profiles').upsert({
    id: u.user.id,
    display_name: p.displayName,
    preferred_position: p.position,
    nickname: p.nickname ?? null,
    shirt_number: p.shirtNumber ?? null,
  });
  if (error) throw error;
}

/** Fotoğrafı avatars/<kullanıcı>/<zaman>.jpg olarak yükler ve profile adresini yazar. */
export async function uploadMyAvatar(localUri: string, mimeType = 'image/jpeg') {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('not_authenticated');
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const path = `${u.user.id}/${Date.now()}.${ext}`;
  const body = await (await fetch(localUri)).arrayBuffer();
  const up = await supabase.storage.from('avatars').upload(path, body, { contentType: mimeType });
  if (up.error) throw up.error;
  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', u.user.id);
  if (error) throw error;
  return url;
}

export async function removeMyAvatar() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('not_authenticated');
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', u.user.id);
  if (error) throw error;
}

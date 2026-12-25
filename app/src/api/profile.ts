import { supabase } from '@/lib/supabase';
import type { ProfileInput } from '@/domain/profile';

export async function fetchMyProfile() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', u.user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveMyProfile(p: ProfileInput) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('not_authenticated');
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: u.user.id, display_name: p.displayName, preferred_position: p.position });
  if (error) throw error;
}

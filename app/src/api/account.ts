import { supabase } from '@/lib/supabase';

/** Hesabı siler (maç kayıtları adsızlaşır) ve oturumu kapatır. */
export async function deleteMyAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await supabase.auth.signOut();
}

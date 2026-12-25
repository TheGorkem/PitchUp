import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';

export type Excuse = { participant_id: string; body: string };

export async function fetchExcuses(matchId: string): Promise<Excuse[]> {
  const { data, error } = await supabase.rpc('list_excuses', { p_match: matchId });
  if (error) throw error;
  return data;
}
/** Boş metin bahaneyi siler. */
export async function saveExcuse(matchId: string, body: string) {
  const { error } = await supabase.rpc('save_excuse', { p_match: matchId, p_body: body });
  if (error) throw toAppError(error, tr.excuses.errors);
}

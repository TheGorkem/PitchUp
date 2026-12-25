import { supabase } from '@/lib/supabase';

export async function voteDuel(groupId: string, winner: string, loser: string) {
  const { error } = await supabase.rpc('vote_duel', { p_group: groupId, p_winner: winner, p_loser: loser });
  if (error) throw error;
}

export async function fetchDuelResults(groupId: string): Promise<{ winner: string; loser: string }[]> {
  const { data, error } = await supabase.rpc('duel_results', { p_group: groupId });
  if (error) throw error;
  return data ?? [];
}

/** Ayın kadroları: kullanıcı id'si → seçtiği oyuncular ve kuruluş anı. `month` "YYYY-MM-01". */
export async function fetchSquads(groupId: string, month: string): Promise<{ squads: Record<string, string[]>; since: Record<string, string> }> {
  const { data, error } = await supabase.from('fantasy_squads').select('user_id, players, created_at').eq('group_id', groupId).eq('month', month);
  if (error) throw error;
  const rows = data ?? [];
  return {
    squads: Object.fromEntries(rows.map((r) => [r.user_id, r.players])),
    since: Object.fromEntries(rows.map((r) => [r.user_id, r.created_at])),
  };
}

export async function saveSquad(groupId: string, players: string[]) {
  const { error } = await supabase.rpc('set_fantasy_squad', { p_group: groupId, p_players: players });
  if (error) throw error;
}

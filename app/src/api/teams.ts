import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { Assignment } from '@/components/TeamBuilder';

const errors = { teams_locked: tr.teams.locked, not_a_player: tr.common.error, forbidden: tr.common.error };

export async function saveTeams(matchId: string, assignments: Assignment[], formationA: string, formationB: string) {
  const { error } = await supabase.rpc('save_teams', {
    p_match: matchId,
    p_assignments: assignments,
    p_formation_a: formationA,
    p_formation_b: formationB,
  });
  if (error) throw toAppError(error, errors);
}

/** Gruptaki oyuncu puanları ve grup ortalaması (puanı olanlar üzerinden; yoksa 6.5). */
export async function fetchGroupRatings(groupId: string): Promise<{ ratings: Record<string, number | null>; mean: number }> {
  const { data, error } = await supabase.from('player_group_stats').select('user_id, rating, rated_matches').eq('group_id', groupId);
  if (error) throw error;
  const rated = data.filter((r) => r.rating !== null);
  const mean = rated.length ? rated.reduce((s, r) => s + Number(r.rating), 0) / rated.length : 6.5;
  return { ratings: Object.fromEntries(data.map((r) => [r.user_id, r.rating === null ? null : Number(r.rating)])), mean };
}

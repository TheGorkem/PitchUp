import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n/tr';

export const MIN_RATED_MATCHES = 3;

const one = (n: number) => n.toFixed(1).replace('.', ',');

/** "7,4" ya da 3 maçtan az puanlı maçı olan için "Yeni". */
export function formatRating(r: number | null, ratedMatches: number): string {
  if (r === null || ratedMatches < MIN_RATED_MATCHES) return tr.stats.newPlayer;
  return one(r);
}
export const formatScore = (n: number) => one(n);

export async function fetchMatchScores(matchId: string) {
  const { data, error } = await supabase
    .from('match_player_scores')
    .select('participant_id, score, rater_count, counts_for_rating, is_mvp')
    .eq('match_id', matchId);
  if (error) throw error;
  return data;
}

export async function fetchMyStats() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return [];
  const { data, error } = await supabase
    .from('player_group_stats')
    .select('*, groups(name)')
    .eq('user_id', u.user.id);
  if (error) throw error;
  return data;
}

export async function fetchLeaderboard(groupId: string) {
  const { data, error } = await supabase
    .from('player_group_stats')
    .select('user_id, rating, rated_matches, profiles(display_name)')
    .eq('group_id', groupId);
  if (error) throw error;
  return data.map((r) => ({
    userId: r.user_id,
    name: r.profiles?.display_name ?? '?',
    rating: r.rating === null ? null : Number(r.rating),
    ratedMatches: r.rated_matches,
  }));
}

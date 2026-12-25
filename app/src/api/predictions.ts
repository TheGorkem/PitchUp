import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { Award, FunVotes, MatchBadge } from '@/domain/awards';

export type { Award, FunVotes };

export type PredictionSummary = {
  open: boolean;
  mine: { goals: Record<string, number>; forma: string | null };
  voters: number;
  crowd: { goals: Record<string, number>; forma: Record<string, number> } | null;
  forma_answer: string | null;
  leaderboard: { user_id: string; name: string; points: number }[] | null;
};

const errors = {
  predictions_closed: tr.predict.closed,
  forbidden: tr.rate.notAllowed,
  rating_window_closed: tr.rate.closed,
};

export async function fetchPredictions(matchId: string): Promise<PredictionSummary> {
  const { data, error } = await supabase.rpc('match_predictions', { p_match: matchId });
  if (error) throw error;
  return data as PredictionSummary;
}

export async function savePredictions(matchId: string, goals: Record<string, number>, forma: string | null) {
  const { error } = await supabase.rpc('save_predictions', { p_match: matchId, p_goals: goals, p_forma: forma as string });
  if (error) throw toAppError(error, errors);
}

export async function setFormaGoal(matchId: string, participant: string | null) {
  const { error } = await supabase.rpc('set_forma_goal', { p_match: matchId, p_participant: participant as string });
  if (error) throw toAppError(error, errors);
}

export async function submitFunVotes(matchId: string, votes: FunVotes) {
  const { error } = await supabase.rpc('submit_fun_votes', { p_match: matchId, p_votes: votes });
  if (error) throw toAppError(error, errors);
}

export async function fetchMyFunVotes(matchId: string): Promise<FunVotes> {
  const { data, error } = await supabase.rpc('my_fun_votes', { p_match: matchId });
  if (error) throw error;
  return (data ?? {}) as FunVotes;
}

/** Oyuncunun gruptaki rozet koleksiyonu. */
export async function fetchBadgeCollection(groupId: string, userId: string): Promise<Partial<Record<MatchBadge, number>>> {
  const { data, error } = await supabase.rpc('badge_collection', { p_group: groupId, p_user: userId });
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.badge, r.times]));
}

export async function fetchAwards(matchId: string): Promise<Award[]> {
  const { data, error } = await supabase.rpc('match_awards', { p_match: matchId });
  if (error) throw error;
  return (data ?? []) as Award[];
}

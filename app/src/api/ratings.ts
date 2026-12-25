import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { RatingInput } from '@/components/RatingForm';

const errors = {
  rating_window_closed: tr.rate.closed,
  forbidden: tr.rate.notAllowed,
  self_rating: tr.common.error,
  not_rateable: tr.common.error,
};

export async function submitRatings(matchId: string, scores: RatingInput[]) {
  const { error } = await supabase.rpc('submit_ratings', { p_match: matchId, p_scores: scores });
  if (error) throw toAppError(error, errors);
}

export async function fetchMyRatingStatus(matchId: string) {
  const { data, error } = await supabase.rpc('my_rating_status', { p_match: matchId });
  if (error) throw error;
  return data;
}

export async function submitMvpVote(matchId: string, nominee: string) {
  const { error } = await supabase.rpc('submit_mvp_vote', { p_match: matchId, p_nominee: nominee });
  if (error) throw toAppError(error, errors);
}

export async function fetchMyMvpVote(matchId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('my_mvp_vote', { p_match: matchId });
  if (error) throw error;
  return data ?? null;
}

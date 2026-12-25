import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { LineInput } from '@/components/ScoreEntry';

export async function submitScore(matchId: string, lines: LineInput[]) {
  const { error } = await supabase.rpc('submit_score', { p_match: matchId, p_lines: lines });
  if (error) throw toAppError(error, { ...tr.score.errors, forbidden: tr.common.error });
}

export async function respondScore(matchId: string, ok: boolean, note: string) {
  const { error } = await supabase.rpc('respond_score', { p_match: matchId, p_ok: ok, p_note: note });
  if (error) throw toAppError(error, tr.approve.errors);
}

export async function fetchScoreDetails(matchId: string) {
  const [lines, approvals] = await Promise.all([
    supabase.from('match_stat_lines').select('participant_id, goals, assists, key_passes').eq('match_id', matchId),
    supabase.from('score_approvals').select('participant_id, version, decision, note').eq('match_id', matchId),
  ]);
  if (lines.error) throw lines.error;
  if (approvals.error) throw approvals.error;
  return { lines: lines.data, approvals: approvals.data };
}

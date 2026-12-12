import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { PendingGoal } from '@/live/outbox';
import type { Database } from '@/lib/types';

export type GoalEvent = Database['public']['Tables']['goal_events']['Row'];

const errors = {
  match_not_live: tr.live.notLive,
  match_not_open: tr.match.notOpen,
  forbidden: tr.live.onlyScorekeeper,
};

const BUSINESS = new Set(['match_not_live', 'match_not_open', 'assist_is_scorer', 'key_pass_duplicate', 'not_a_player', 'forbidden']);

/** Yalnızca bilinen iş kuralı redleri kalıcıdır; oturum süresi, sunucu ve kilit hataları yeniden denenir. */
export const isPermanent = (e: { code?: string; message?: string }) =>
  e.code === '42501' || (e.code === 'P0001' && BUSINESS.has(e.message ?? ''));

/** Kalıcı hatalar (yetki, maç bitti) kuyrukta sonsuza kadar beklememeli; ağ hataları yeniden denenir. */
export class PermanentError extends Error {}

const rpc = async (fn: string, args: Record<string, unknown>) => {
  const { error } = await supabase.rpc(fn as never, args as never);
  if (error) {
    const e = toAppError(error, errors);
    if (isPermanent(error as { code?: string; message?: string })) throw new PermanentError(e.message);
    throw e;
  }
};

export const startMatch = (matchId: string) => rpc('start_match', { p_match: matchId });
export const endMatch = (matchId: string) => rpc('end_match', { p_match: matchId });
export const transferScorekeeper = (matchId: string, userId: string) => rpc('transfer_scorekeeper', { p_match: matchId, p_to_user: userId });

export const sendGoal = (g: PendingGoal) =>
  rpc('record_goal', {
    p_id: g.id,
    p_match: g.matchId,
    p_team: g.team,
    p_scorer: g.scorerId,
    p_assist: g.assistId ?? null,
    p_key_pass: g.keyPassId ?? null,
    p_own_goal: g.ownGoal,
    p_minute: g.minute,
  });

export const sendDelete = (id: string) => rpc('delete_goal', { p_id: id });

export async function fetchGoals(matchId: string): Promise<GoalEvent[]> {
  const { data, error } = await supabase.from('goal_events').select('*').eq('match_id', matchId).order('created_at');
  if (error) throw error;
  return data;
}

import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { DisputeRow } from '@/components/GoalList';

const errors = { dispute_window_closed: tr.disputes.windowClosed, forbidden: tr.common.error };

export async function raiseDispute(goalId: string, note: string) {
  const { error } = await supabase.rpc('raise_dispute', { p_goal: goalId, p_note: note });
  if (error) throw toAppError(error, errors);
}

export async function resolveDispute(disputeId: string, action: 'resolved' | 'dismissed') {
  const { error } = await supabase.rpc('resolve_dispute', { p_dispute: disputeId, p_action: action });
  if (error) throw toAppError(error, errors);
}

export async function fetchDisputes(goalIds: string[]): Promise<DisputeRow[]> {
  if (!goalIds.length) return [];
  const { data, error } = await supabase.from('event_disputes').select('id, goal_event_id, note, status').in('goal_event_id', goalIds);
  if (error) throw error;
  return data.map((d) => ({ id: d.id, goalId: d.goal_event_id, note: d.note, status: d.status }));
}

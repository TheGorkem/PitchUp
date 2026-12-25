import { supabase } from '@/lib/supabase';

export type ReportReason = 'abuse' | 'fake' | 'inappropriate_photo' | 'cheating' | 'other';

export async function reportUser(userId: string, groupId: string, reason: ReportReason, note: string) {
  const { error } = await supabase.rpc('report_user', { p_user: userId, p_group: groupId, p_reason: reason, p_note: note });
  if (error) throw error;
}
export async function blockUser(userId: string) {
  const { error } = await supabase.rpc('block_user', { p_user: userId });
  if (error) throw error;
}
export async function unblockUser(userId: string) {
  const { error } = await supabase.rpc('unblock_user', { p_user: userId });
  if (error) throw error;
}
export async function fetchMyBlocks(): Promise<string[]> {
  const { data, error } = await supabase.rpc('my_blocks');
  if (error) throw error;
  return data ?? [];
}

/** Engellediklerimin adları (engeli kaldırma listesi için). */
export async function fetchBlockedProfiles(ids: string[]) {
  if (!ids.length) return [];
  const { data, error } = await supabase.from('profiles').select('id, display_name').in('id', ids);
  if (error) throw error;
  return data;
}

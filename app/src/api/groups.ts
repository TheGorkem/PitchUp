import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { Database } from '@/lib/types';

export type Group = Database['public']['Tables']['groups']['Row'];
const errors = { invalid_invite: tr.groups.invalidInvite };

export function inviteUrl(code: string): string {
  return `halisaha://join/${code}`;
}

export async function createGroup(name: string): Promise<Group> {
  const { data, error } = await supabase.rpc('create_group', { p_name: name });
  if (error) throw toAppError(error, errors);
  return data as Group;
}

export async function joinGroup(code: string): Promise<Group> {
  const { data, error } = await supabase.rpc('join_group_by_code', { p_code: code });
  if (error) throw toAppError(error, errors);
  return data as Group;
}

export async function setMemberRole(groupId: string, userId: string, role: 'admin' | 'member') {
  const { error } = await supabase.rpc('set_member_role', { p_group: groupId, p_user: userId, p_role: role });
  if (error) throw toAppError(error, errors);
}

export async function fetchMyGroups(): Promise<Group[]> {
  const { data, error } = await supabase.from('groups').select('*').order('created_at');
  if (error) throw error;
  return data;
}

export async function fetchGroup(groupId: string) {
  const [group, members, matches, past] = await Promise.all([
    supabase.from('groups').select('*').eq('id', groupId).single(),
    supabase.from('group_members').select('role, user_id, profiles(display_name, preferred_position, nickname, shirt_number, avatar_url)').eq('group_id', groupId),
    supabase
      .from('matches')
      .select('*')
      .eq('group_id', groupId)
      .in('status', ['planned', 'live'])
      .order('starts_at'),
    supabase
      .from('matches')
      .select('*')
      .eq('group_id', groupId)
      .in('status', ['ended', 'finalized'])
      .order('starts_at', { ascending: false })
      .limit(10),
  ]);
  for (const r of [group, members, matches, past]) if (r.error) throw r.error;
  return { group: group.data!, members: members.data!, matches: matches.data!, pastMatches: past.data! };
}

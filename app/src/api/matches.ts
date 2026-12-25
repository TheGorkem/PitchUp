import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { Database } from '@/lib/types';
import type { MatchInput } from '@/components/MatchForm';

export type Match = Database['public']['Tables']['matches']['Row'];
export type Participant = Database['public']['Tables']['match_participants']['Row'] & {
  profiles: { display_name: string; preferred_position: Database['public']['Enums']['position'] | null; avatar_url?: string | null } | null;
};
export type AttendanceChoice = 'going' | 'not_going' | 'spectator';

const errors = { match_not_open: tr.match.notOpen, forbidden: tr.common.error, capacity_below_going: tr.match.capacityBelowGoing };

export async function createMatch(groupId: string, m: MatchInput): Promise<Match> {
  const { data, error } = await supabase.rpc('create_match', {
    p_group: groupId,
    p_venue_name: m.venueName,
    p_venue_address: m.venueAddress,
    p_map_url: m.mapUrl,
    p_starts_at: m.startsAt.toISOString(),
    p_ends_at: m.endsAt.toISOString(),
    p_players_per_team: m.playersPerTeam,
    p_fee_note: m.feeNote,
  });
  if (error) throw toAppError(error, errors);
  return data as Match;
}

export async function setAttendance(matchId: string, choice: AttendanceChoice) {
  const { error } = await supabase.rpc('set_attendance', { p_match: matchId, p_choice: choice });
  if (error) throw toAppError(error, errors);
}

export async function addGuest(matchId: string, name: string) {
  const { error } = await supabase.rpc('add_guest', { p_match: matchId, p_name: name });
  if (error) throw toAppError(error, errors);
}

export async function removeParticipant(participantId: string) {
  const { error } = await supabase.rpc('remove_participant', { p_participant: participantId });
  if (error) throw toAppError(error, errors);
}

export async function fetchMatch(matchId: string): Promise<{ match: Match; participants: Participant[]; canManage: boolean }> {
  const [match, participants, canManage] = await Promise.all([
    supabase.from('matches').select('*').eq('id', matchId).single(),
    supabase
      .from('match_participants')
      .select('*, profiles!match_participants_user_id_fkey(display_name, preferred_position, avatar_url)')
      .eq('match_id', matchId)
      .order('responded_at'),
    supabase.rpc('can_manage_match', { m: matchId }),
  ]);
  if (match.error) throw match.error;
  if (participants.error) throw participants.error;
  return { match: match.data, participants: participants.data as Participant[], canManage: !!canManage.data };
}

export const participantName = (p: Pick<Participant, 'guest_name' | 'profiles'>) =>
  p.profiles?.display_name ?? p.guest_name ?? '?';

/** Benim bu maçlardaki katılımım (grup sayfasındaki durum etiketleri için). */
export async function fetchMyParticipations(matchIds: string[]) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user || matchIds.length === 0) return {};
  const { data, error } = await supabase
    .from('match_participants')
    .select('match_id, attendance, role')
    .eq('user_id', u.user.id)
    .in('match_id', matchIds);
  if (error) throw error;
  return Object.fromEntries(data.map((p) => [p.match_id, { attendance: p.attendance, role: p.role }]));
}

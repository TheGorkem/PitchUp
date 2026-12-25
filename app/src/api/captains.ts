import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import type { TeamSide } from '@/domain/types';
import type { Captains, SlotAssignment } from '@/components/TeamBuilder';

const errors = {
  teams_locked: tr.teams.locked,
  not_captain: tr.captain.notCaptain,
  not_in_team: tr.captain.notInTeam,
  same_captain: tr.captain.sameCaptain,
  captain_needs_account: tr.captain.needsAccount,
  not_a_player: tr.common.error,
  forbidden: tr.common.error,
};

export async function setCaptains(matchId: string, captains: Captains) {
  const { error } = await supabase.rpc('set_captains', {
    p_match: matchId,
    p_captain_a: captains.A as string,
    p_captain_b: captains.B as string,
  });
  if (error) throw toAppError(error, errors);
}

export async function saveMyTeam(matchId: string, formation: string, slots: SlotAssignment[]) {
  const { error } = await supabase.rpc('save_my_team', { p_match: matchId, p_formation: formation, p_slots: slots });
  if (error) throw toAppError(error, errors);
}

/** Kullanıcının kaptanı olduğu takım. Kaptan o takımda değilse (yönetici taşıdıysa) kaptanlık sayılmaz. */
export function captainSide(
  match: { captain_a: string | null; captain_b: string | null },
  participants: { id: string; user_id: string | null; team: TeamSide | null }[],
  userId: string | undefined,
): TeamSide | null {
  if (!userId) return null;
  const me = participants.find((p) => p.user_id === userId);
  if (!me) return null;
  if (me.id === match.captain_a && me.team === 'A') return 'A';
  if (me.id === match.captain_b && me.team === 'B') return 'B';
  return null;
}

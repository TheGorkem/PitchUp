import { supabase } from '@/lib/supabase';
import type { SeasonMatch } from '@/domain/season';
import type { TeamSide } from '@/domain/types';

type M = { id: string; starts_at: string; score_a: number | null; score_b: number | null };
type P = { id: string; match_id: string; user_id: string | null; team: TeamSide | null; slot: string | null; attendance: string; role: string; profiles: { display_name: string } | null };
type L = { match_id: string; participant_id: string; goals: number; assists: number };
type S = { match_id: string; participant_id: string; score: number | null; is_mvp: boolean };

/** Sunucu satırlarından sezon maçları: yalnızca skoru kesinleşmiş maçlar ve hesabı olan oyuncular. */
export function buildSeasonMatches(matches: M[], parts: P[], lines: L[], scores: S[]): SeasonMatch[] {
  const line = new Map(lines.map((l) => [l.participant_id, l]));
  const score = new Map(scores.map((s) => [s.participant_id, s]));
  return matches
    .filter((m) => m.score_a !== null && m.score_b !== null)
    .map((m) => ({
      id: m.id,
      startsAt: m.starts_at,
      scoreA: m.score_a!,
      scoreB: m.score_b!,
      players: parts
        .filter((p) => p.match_id === m.id && p.user_id && p.team && p.attendance === 'going' && p.role !== 'spectator')
        .map((p) => ({
          userId: p.user_id!,
          name: p.profiles?.display_name ?? '?',
          team: p.team!,
          goals: line.get(p.id)?.goals ?? 0,
          assists: line.get(p.id)?.assists ?? 0,
          score: score.get(p.id)?.score ?? null,
          mvp: !!score.get(p.id)?.is_mvp,
          gk: p.slot === 'gk',
        })),
    }));
}

/** Grubun verilen tarihten bu yana skoru kesinleşmiş maçları (tarih yoksa hepsi). */
export async function fetchSeason(groupId: string, from: Date | null): Promise<SeasonMatch[]> {
  let q = supabase
    .from('matches')
    .select('id, starts_at, score_a, score_b')
    .eq('group_id', groupId)
    .eq('score_state', 'confirmed')
    .order('starts_at');
  if (from) q = q.gte('starts_at', from.toISOString());
  const { data: matches, error } = await q;
  if (error) throw error;
  if (!matches.length) return [];
  const ids = matches.map((m) => m.id);
  const [parts, lines, scores] = await Promise.all([
    supabase.from('match_participants').select('id, match_id, user_id, team, slot, attendance, role, profiles(display_name)').in('match_id', ids),
    supabase.from('match_stat_lines').select('match_id, participant_id, goals, assists').in('match_id', ids),
    supabase.from('match_player_scores').select('match_id, participant_id, score, is_mvp').in('match_id', ids),
  ]);
  for (const r of [parts, lines, scores]) if (r.error) throw r.error;
  return buildSeasonMatches(matches, parts.data as P[], lines.data as L[], scores.data as S[]);
}

import { supabase } from '@/lib/supabase';
import type { BoardRow, GameId } from '@/domain/arcade';

export async function submitArcadeScore(game: GameId, score: number, playedAt: string) {
  const { error } = await supabase.rpc('submit_arcade_score', { p_game: game, p_score: score, p_played_at: playedAt });
  if (error) throw error;
}

/** `groupId` null ise ortak grupta olduğum herkes. */
export async function fetchArcadeBoard(game: GameId, groupId: string | null, weekly: boolean): Promise<BoardRow[]> {
  const { data, error } = await supabase.rpc('arcade_leaderboard', { p_game: game, p_group: groupId ?? undefined, p_weekly: weekly });
  if (error) throw error;
  return (data ?? []).map((r) => ({ userId: r.user_id, name: r.name, photoUrl: r.avatar_url, best: r.best }));
}

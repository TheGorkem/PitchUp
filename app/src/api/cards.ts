import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import { computeDrops, effective, formSwing, overall, type Attr, type CardValues, type FormSwing, type MatchLine } from '@/domain/cards';
import type { Position } from '@/domain/types';
import type { CardInput } from '@/components/CardEditor';
import type { ObjectionInput } from '@/components/ObjectionForm';

const HISTORY_DAYS = 120;

export type CardView = {
  userId: string;
  position: Position;
  base: CardValues;
  drops: CardValues;
  reasons: Partial<Record<Attr, string>>;
  values: CardValues;
  overall: number;
  status: 'provisional' | 'locked';
  windowMatches: number;
  form: FormSwing | null;
};

type CardRow = {
  user_id: string; position: Position; status: string; window_matches: number;
  pace: number; stamina: number; shooting: number; finishing: number; passing: number; defending: number;
};

export function toCardView(row: CardRow, lines: MatchLine[], now = new Date()): CardView {
  const base: CardValues = {
    pace: row.pace, stamina: row.stamina, shooting: row.shooting,
    finishing: row.finishing, passing: row.passing, defending: row.defending,
  };
  const { drops, reasons } = computeDrops(lines, now);
  const values = effective(base, drops);
  return {
    userId: row.user_id, position: row.position, base, drops, reasons, values, overall: overall(values),
    status: row.status === 'locked' ? 'locked' : 'provisional', windowMatches: row.window_matches, form: formSwing(lines, now),
  };
}

/** Gruptaki tüm kartlar, kesintileri hesaplanmış hâliyle. Anahtar: kullanıcı id. */
export async function fetchGroupCards(groupId: string): Promise<Record<string, CardView>> {
  const since = new Date(Date.now() - HISTORY_DAYS * 86_400_000).toISOString();
  const [cards, hist] = await Promise.all([
    supabase.from('player_cards').select('*').eq('group_id', groupId),
    supabase
      .from('match_participants')
      .select('user_id, matches!match_participants_match_id_fkey!inner(starts_at, group_id, score_state), match_stat_lines(goals, assists, key_passes), match_player_scores(score, counts_for_rating)')
      .eq('matches.group_id', groupId)
      .eq('matches.score_state', 'confirmed')
      .gte('matches.starts_at', since)
      .not('team', 'is', null)
      .not('user_id', 'is', null),
  ]);
  if (cards.error) throw cards.error;
  if (hist.error) throw hist.error;
  const lines: Record<string, MatchLine[]> = {};
  for (const h of hist.data) {
    const s = h.match_stat_lines[0];
    const r = h.match_player_scores.find((x) => x.counts_for_rating && x.score !== null);
    (lines[h.user_id!] ??= []).push({
      date: new Date(h.matches.starts_at),
      goals: s?.goals ?? 0, assists: s?.assists ?? 0, keyPasses: s?.key_passes ?? 0,
      rating: r ? Number(r.score) : null,
    });
  }
  const now = new Date();
  return Object.fromEntries(cards.data.map((c) => [c.user_id, toCardView(c as CardRow, lines[c.user_id] ?? [], now)]));
}

export async function fetchOpenObjections(groupId: string, userId: string) {
  const { data, error } = await supabase
    .from('card_objections')
    .select('id, attribute, note, suggested, raised_by, created_at')
    .eq('group_id', groupId).eq('user_id', userId).eq('status', 'open')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as { id: string; attribute: Attr; note: string; suggested: number | null; raised_by: string | null; created_at: string }[];
}

export async function saveMyCard(groupId: string, card: CardInput) {
  const { error } = await supabase.rpc('save_my_card', { p_group: groupId, p_card: card });
  if (error) throw toAppError(error, tr.cards.errors);
}

export async function objectCard(groupId: string, userId: string, o: ObjectionInput) {
  const { data, error } = await supabase.rpc('object_card', {
    p_group: groupId, p_user: userId, p_attribute: o.attribute, p_note: o.note, p_suggested: o.suggested as number,
  });
  if (error) {
    if ((error as { code?: string }).code === '23505') throw toAppError({ message: 'duplicate' }, tr.cards.errors);
    throw toAppError(error, tr.cards.errors);
  }
  return data as { status: string };
}

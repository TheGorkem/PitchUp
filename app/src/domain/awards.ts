/** Maç sonu eğlence oylarının kategorileri, rozetler ve ödül satırı. */
export type FunCategory = 'balon' | 'surpriz' | 'ayaksiz' | 'rezil' | 'kurtarici';
export const FUN_CATEGORIES: FunCategory[] = ['rezil', 'kurtarici', 'balon', 'surpriz', 'ayaksiz'];

/** Sunucudaki _fun_badges() ile aynı liste. */
export const HERO_BADGES = ['direk', 'cigersiz', 'duvar', 'son_dakika', 'taksici'] as const;
export const SHAME_BADGES = ['hayalet', 'oksijen', 'gizli_forvet', 'wifi', 'toreira', 'dosta_korku', 'pas_grevi', 'trafik', 'hesap'] as const;
export type MatchBadge = (typeof HERO_BADGES)[number] | (typeof SHAME_BADGES)[number];
export const MATCH_BADGES: MatchBadge[] = [...HERO_BADGES, ...SHAME_BADGES];
export const BADGE_EMOJI: Record<MatchBadge, string> = {
  direk: '🥅', cigersiz: '🫁', duvar: '🧱', son_dakika: '⏱️', taksici: '🚕',
  hayalet: '👻', oksijen: '💨', gizli_forvet: '🕵️', wifi: '📶', toreira: '🎭', dosta_korku: '🙈', pas_grevi: '✋', trafik: '🚦', hesap: '💸',
};
export const isHero = (b: MatchBadge) => (HERO_BADGES as readonly string[]).includes(b);
export const isBadge = (c: string): c is MatchBadge => (MATCH_BADGES as string[]).includes(c);

/** Günün kurtarıcısı oyunda "Direk" adayı; sunucudan aday boş (null) döner. */
export const POST = 'direk';

export type FunVotes = Partial<Record<FunCategory | MatchBadge, string>>;
export type Award = { category: FunCategory | MatchBadge | 'mvp'; nominee_participant_id: string | null; votes: number };

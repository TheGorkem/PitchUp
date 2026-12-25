import { isBadge, type Award, type MatchBadge } from './awards';

/** "1'i", "2'si", "10'u": sayıya gelen iyelik eki. */
export function countSuffix(n: number): string {
  const ones = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'];
  const tens = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'];
  return `${n}'${n % 10 ? ones[n % 10] : tens[Math.floor(n / 10) % 10]}`;
}

const DAY = 86_400_000;
const IST_OFFSET = 3 * 60 * 60 * 1000; // Türkiye UTC+3, yaz saati yok
const dayNo = (t: number) => Math.floor((t + IST_OFFSET) / DAY);

export type Expose = {
  opener: string;
  villain: string | null;
  hero: string | null;
  badges: { badge: MatchBadge; names: string }[];
  guilty: string | null;
};

type Input = {
  playerCount: number;
  startsAt: string;
  awards: Award[];
  /** Mahkemede suçlu bulunanların adları. */
  guilty: string[];
  /** Aday boşsa "Direk". */
  nameOf: (participantId: string | null) => string;
  now?: Date;
};

/** İfşa görselinin içeriği; paylaşacak bir şey yoksa null. */
export function buildExpose({ playerCount, startsAt, awards, guilty, nameOf, now = new Date() }: Input): Expose | null {
  const names = (cat: Award['category']) => {
    const w = awards.filter((a) => a.category === cat);
    return w.length ? w.map((a) => nameOf(a.nominee_participant_id)).join(', ') : null;
  };
  const ghosts = new Set(awards.filter((a) => a.category === 'hayalet' || a.category === 'oksijen').map((a) => a.nominee_participant_id)).size;
  const ago = dayNo(now.getTime()) - dayNo(Date.parse(startsAt));
  const day = ago === 0 ? 'Bugün' : ago === 1 ? 'Dün' : 'O gün';
  // Görsele hepsi sığmayabilir: en çok oy alan rozet önce.
  const byVotes = [...awards].sort((a, b) => b.votes - a.votes);
  const badges = [...new Set(byVotes.map((a) => a.category).filter(isBadge))].map((badge) => ({ badge, names: names(badge)! }));
  const villain = names('rezil');
  const hero = names('kurtarici');
  if (!villain && !hero && !badges.length && !guilty.length) return null;
  return {
    opener: `${day} sahada ${playerCount} kişiydik, ${ghosts ? `${countSuffix(ghosts)} hayaletti.` : 'hayalet çıkmadı.'}`,
    villain,
    hero,
    badges,
    guilty: guilty.length ? [...new Set(guilty)].join(', ') : null,
  };
}

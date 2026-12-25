import { tr } from '@/i18n/tr';
import { matchPhase } from './score';

const c = tr.groups.chip;

/** Grup sayfasının ihtiyaç duyduğu maç alanları. */
export type HubMatch = {
  id: string;
  status: string;
  score_state: string;
  starts_at: string;
  score_confirmed_at: string | null;
  score_a: number | null;
  score_b: number | null;
};
export type MyParticipation = { attendance: string; role: string } | null;
export type ChipTone = 'green' | 'orange' | 'gold' | 'gray';
export type Chip = { label: string; tone: ChipTone };

/** Henüz başlamamış ilk maç (liste başlama saatine göre sıralı gelir). */
export function nextMatch<T extends HubMatch>(matches: T[], now = Date.now()): T | null {
  return matches.find((m) => matchPhase(m, now) === 'planned') ?? null;
}

/** Maç kartındaki durum etiketi: maç öncesi benim katılımım, sonrasında sıradaki adım. */
export function matchChip(m: HubMatch, me: MyParticipation, now = Date.now()): Chip {
  switch (matchPhase(m, now)) {
    case 'planned':
      if (!me) return { label: c.noAnswer, tone: 'orange' };
      if (me.role === 'spectator') return { label: c.spectator, tone: 'gray' };
      if (me.attendance === 'going') return { label: c.going, tone: 'green' };
      if (me.attendance === 'waitlist') return { label: c.waitlist, tone: 'orange' };
      return { label: c.notGoing, tone: 'gray' };
    case 'enterScore':
      return { label: c.awaitingScore, tone: 'gray' };
    case 'pending':
      return { label: c.awaitingApproval, tone: 'orange' };
    case 'rating': {
      const played = me?.role === 'player' && me.attendance === 'going';
      return played ? { label: c.rate, tone: 'gold' } : { label: c.rating, tone: 'gray' };
    }
    case 'results':
      return { label: c.results, tone: 'green' };
  }
}

/** "Yeşiller 5 – 3 Turuncular"; skor girilmediyse null. */
export function scoreLine(m: Pick<HubMatch, 'score_a' | 'score_b'>): string | null {
  if (m.score_a === null || m.score_b === null) return null;
  return `${tr.teams.teamName.A} ${m.score_a} – ${m.score_b} ${tr.teams.teamName.B}`;
}

/** Avatar için ilk iki harf. */
export function initials(name: string): string {
  const s = name.trim();
  return s ? s.slice(0, 2).toLocaleUpperCase('tr') : '?';
}

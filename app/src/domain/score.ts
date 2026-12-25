import type { TeamSide } from './types';

/** Maç sonu bir oyuncu için girilen istatistik. */
export type StatLine = { participantId: string; team: TeamSide; goals: number; assists: number; keyPasses: number };

export function scoreFromLines(lines: StatLine[]): Record<TeamSide, number> {
  const s = { A: 0, B: 0 };
  for (const l of lines) s[l.team] += l.goals;
  return s;
}

/** Asist sayısı gol sayısını geçen takımlar (sunucu da aynı kuralla reddeder). */
export function lineWarnings(lines: StatLine[]): TeamSide[] {
  return (['A', 'B'] as const).filter((t) => {
    const team = lines.filter((l) => l.team === t);
    return team.reduce((s, l) => s + l.assists, 0) > team.reduce((s, l) => s + l.goals, 0);
  });
}

export type MatchPhase = 'planned' | 'enterScore' | 'pending' | 'rating' | 'results';
type PhaseInput = { status: string; score_state: string; starts_at: string; score_confirmed_at: string | null };
const DAY = 24 * 3600_000;

/** Maç detayında hangi adımın gösterileceği. */
export function matchPhase(m: PhaseInput, now = Date.now()): MatchPhase {
  if (m.status === 'finalized') return 'results';
  if (m.score_state === 'pending') return 'pending';
  if (m.score_state === 'confirmed') {
    return m.score_confirmed_at && now < Date.parse(m.score_confirmed_at) + DAY ? 'rating' : 'results';
  }
  return now >= Date.parse(m.starts_at) ? 'enterScore' : 'planned';
}

/** Skoru girenin dışında onay verebilecek n hesaptan yarısından fazlası (sunucudaki _score_needed ile aynı). */
export const neededApprovals = (n: number) => Math.floor(n / 2) + 1;

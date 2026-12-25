import type { MatchPhase } from './score';

/** Maç detayındaki adım şeridi: Katıl → Takımlar → Skor → Onay → Puan. */
export const MATCH_STEPS = ['join', 'teams', 'score', 'approve', 'rate'] as const;
export type MatchStep = (typeof MATCH_STEPS)[number];

/** Şu an hangi adımdayız (0..4); 5 = hepsi bitti. */
export function currentStep(phase: MatchPhase, hasTeams: boolean): number {
  switch (phase) {
    case 'planned':
      return hasTeams ? 1 : 0;
    case 'enterScore':
      return 2;
    case 'pending':
      return 3;
    case 'rating':
      return 4;
    case 'results':
      return 5;
  }
}

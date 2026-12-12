import type { TeamSide } from './types';

export type ScoreGoal = { id: string; team: TeamSide; scorerId: string; deleted?: boolean };

export function computeScore(goals: ScoreGoal[]): Record<TeamSide, number> {
  const s = { A: 0, B: 0 };
  for (const g of goals) if (!g.deleted) s[g.team]++;
  return s;
}

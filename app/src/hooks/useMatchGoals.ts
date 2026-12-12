import { useQuery } from '@tanstack/react-query';
import { fetchDisputes } from '@/api/disputes';
import { participantName, type Participant } from '@/api/matches';
import type { GoalEvent } from '@/api/live';
import type { GoalRow } from '@/components/GoalList';

export function toGoalRows(goals: GoalEvent[], participants: Participant[]): GoalRow[] {
  const name = (id: string | null) => {
    const p = id ? participants.find((x) => x.id === id) : undefined;
    return p ? participantName(p) : null;
  };
  return goals.map((g) => ({
    id: g.id,
    team: g.team,
    minute: g.minute,
    scorer: name(g.scorer_id) ?? '?',
    assist: name(g.assist_id),
    keyPass: name(g.key_pass_id),
    ownGoal: g.own_goal,
    deleted: !!g.deleted_at,
  }));
}

export const useDisputes = (matchId: string, goalIds: string[]) =>
  useQuery({ queryKey: ['disputes', matchId, goalIds.join(',')], queryFn: () => fetchDisputes(goalIds) });

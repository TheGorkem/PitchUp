import { Alert, ScrollView } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchGroupRatings, saveTeams } from '@/api/teams';
import { useMatch } from '@/hooks/useMatch';
import { useGroupCards } from '@/hooks/useGroupCards';
import { TeamBuilder, type Assignment } from '@/components/TeamBuilder';

export default function TeamsScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const q = useMatch(matchId);
  const cards = useGroupCards(q.data?.match.group_id);
  const groupId = q.data?.match.group_id;
  const ratings = useQuery({ queryKey: ['ratings', groupId], queryFn: () => fetchGroupRatings(groupId!), enabled: !!groupId });
  const save = useMutation({
    mutationFn: ({ a, fa, fb }: { a: Assignment[]; fa: string; fb: string }) => saveTeams(matchId, a, fa, fb),
    onSuccess: () => {
      Alert.alert(tr.teams.saved);
      router.back();
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  if (!q.data || !ratings.data) return <Stack.Screen options={{ title: tr.teams.title }} />;
  const { match, participants, canManage } = q.data;
  const players = participants
    .filter((p) => p.attendance === 'going' && p.role !== 'spectator')
    .map((p) => ({
      id: p.id,
      name: participantName(p),
      rating: p.user_id ? ratings.data.ratings[p.user_id] ?? null : null,
      position: p.profiles?.preferred_position ?? null,
      team: p.team,
      slot: p.slot,
      card: p.user_id ? cards.data?.[p.user_id]?.values ?? null : null,
    }));
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.teams.title }} />
      <TeamBuilder
        players={players}
        playersPerTeam={match.players_per_team}
        groupMean={ratings.data.mean}
        editable={canManage && !match.teams_locked}
        initialFormations={{ A: match.formation_a, B: match.formation_b }}
        saving={save.isPending}
        onSave={(a, fa, fb) => save.mutate({ a, fa, fb })}
      />
    </ScrollView>
  );
}

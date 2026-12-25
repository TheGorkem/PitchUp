import { Alert, Pressable, ScrollView, Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchScoreDetails, submitScore } from '@/api/score';
import { useMatch } from '@/hooks/useMatch';
import { ScoreEntry, type LineInput } from '@/components/ScoreEntry';
import { useTheme } from '@/theme';

export default function ScoreScreen() {
  const { nightText } = useTheme();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const match = useMatch(matchId);
  const details = useQuery({ queryKey: ['score', matchId], queryFn: () => fetchScoreDetails(matchId) });
  const submit = useMutation({
    mutationFn: (lines: LineInput[]) => submitScore(matchId, lines),
    onSuccess: () => {
      Alert.alert(tr.score.sent);
      router.replace(`/match/${matchId}/approve`);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  if (!match.data || !details.data) return <Stack.Screen options={{ title: tr.score.title }} />;
  const players = match.data.participants
    .filter((p) => p.attendance === 'going' && p.role !== 'spectator' && p.team)
    .map((p) => ({ id: p.id, name: participantName(p), team: p.team! }));
  const initial = Object.fromEntries(
    details.data.lines.map((l) => [l.participant_id, { goals: l.goals, assists: l.assists, keyPasses: l.key_passes }]),
  );
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.score.title }} />
      {players.length ? (
        <ScoreEntry players={players} initial={initial} onSubmit={(l) => submit.mutate(l)} saving={submit.isPending} />
      ) : (
        <Pressable style={{ padding: 16 }} onPress={() => router.push(`/match/${matchId}/teams`)}>
          <Text style={nightText}>{tr.score.noTeams}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

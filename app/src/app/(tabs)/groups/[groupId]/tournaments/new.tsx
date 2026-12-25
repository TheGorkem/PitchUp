import { Alert, ScrollView } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createTournament } from '@/api/tournaments';
import { knockoutFixtures, leagueFixtures } from '@/domain/tournament';
import { TournamentForm, type TournamentInput } from '@/components/TournamentForm';
import { useGroup } from '@/hooks/useGroups';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

export default function NewTournament() {
  const styles = useStyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const qc = useQueryClient();
  const group = useGroup(groupId);
  const players = (group.data?.members ?? []).map((m) => ({ id: m.user_id, name: m.profiles?.nickname || m.profiles?.display_name || '?' }));
  const create = useMutation({
    mutationFn: (v: TournamentInput) =>
      createTournament(groupId, v.name, v.format, v.teams, v.format === 'league' ? leagueFixtures(v.teams.length) : knockoutFixtures(v.teams.length)),
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['tournaments', groupId] });
      router.replace(`/groups/${groupId}/tournaments/${id}`);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: tr.tournament.create }} />
      <TournamentForm players={players} onSubmit={(v) => create.mutate(v)} busy={create.isPending} />
    </ScrollView>
  );
}

const useStyles = makeStyles((night) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 16, paddingBottom: 48 },
}));

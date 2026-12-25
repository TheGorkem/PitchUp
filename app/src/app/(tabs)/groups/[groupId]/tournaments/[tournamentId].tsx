import { Alert, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTournament, setFixtureResult, type TournamentFixture } from '@/api/tournaments';
import { Bracket, FixtureRow, LeagueTableView } from '@/components/Tournament';
import { GlassCard } from '@/components/Night';
import { useGroup } from '@/hooks/useGroups';
import { useSession } from '@/hooks/useSession';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

export default function TournamentDetail() {
  const styles = useStyles();
  const { groupId, tournamentId } = useLocalSearchParams<{ groupId: string; tournamentId: string }>();
  const { session } = useSession();
  const qc = useQueryClient();
  const group = useGroup(groupId);
  const q = useQuery({ queryKey: ['tournament', tournamentId], queryFn: () => fetchTournament(tournamentId) });
  const canEdit = (group.data?.members ?? []).some((m) => m.user_id === session?.user.id && m.role === 'admin');
  const save = useMutation({
    mutationFn: ({ f, h, a, w }: { f: TournamentFixture; h: number; a: number; w: number | null }) =>
      setFixtureResult(f.id, h, a, w === null ? null : q.data!.teams[w].id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tournament', tournamentId] }),
    onError: (e: Error) => Alert.alert(e.message),
  });
  const t = q.data;
  const names = t?.teams.map((x) => x.name) ?? [];
  const rounds = [...new Set(t?.fixtures.map((f) => f.round) ?? [])];
  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: t?.name ?? tr.tournament.list }} />
      {t?.format === 'league' ? (
        <>
          <LeagueTableView names={names} fixtures={t.fixtures} />
          <Text style={styles.section}>{tr.tournament.fixtures}</Text>
          {rounds.map((r) => (
            <View key={r} style={{ gap: 6 }}>
              <Text style={styles.round}>{tr.tournament.round(r)}</Text>
              <GlassCard style={styles.card}>
                {t.fixtures.filter((f) => f.round === r).map((f) => (
                  <FixtureRow key={f.id} names={names} fixture={f} canEdit={canEdit} onSave={(h, a, w) => save.mutate({ f, h, a, w })} />
                ))}
              </GlassCard>
            </View>
          ))}
        </>
      ) : null}
      {t?.format === 'knockout' ? (
        <Bracket names={names} fixtures={t.fixtures} canEdit={canEdit} onSave={(f, h, a, w) => save.mutate({ f: f as TournamentFixture, h, a, w })} />
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((night) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  section: { color: night.text, fontSize: 18, fontWeight: '800', marginTop: 8 },
  round: { color: night.textMuted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  card: { paddingVertical: 4, paddingHorizontal: 14 },
}));

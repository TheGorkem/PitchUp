import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { raiseDispute, resolveDispute } from '@/api/disputes';
import { useMatch } from '@/hooks/useMatch';
import { useGoals } from '@/hooks/useGoals';
import { toGoalRows, useDisputes } from '@/hooks/useMatchGoals';
import { useSession } from '@/hooks/useSession';
import { computeScore } from '@/domain/score';
import { GoalList } from '@/components/GoalList';
import { MatchResults } from '@/components/MatchResults';

const DAY = 24 * 3600_000;

export default function SummaryScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const match = useMatch(matchId);
  const goals = useGoals(matchId);
  const disputes = useDisputes(matchId, (goals.data ?? []).map((g) => g.id));
  const [disputing, setDisputing] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const onError = (e: Error) => Alert.alert(e.message);
  const raise = useMutation({
    mutationFn: () => raiseDispute(disputing!, note),
    onSuccess: () => {
      setDisputing(null);
      setNote('');
      Alert.alert(tr.disputes.sent);
      disputes.refetch();
    },
    onError,
  });
  const resolve = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'resolved' | 'dismissed' }) => resolveDispute(id, action),
    onSuccess: () => disputes.refetch(),
    onError,
  });

  if (!match.data || !goals.data) return <Stack.Screen options={{ title: tr.match.summary }} />;
  const { match: m, participants } = match.data;
  const rows = toGoalRows(goals.data, participants);
  const score = computeScore(rows.map((r) => ({ id: r.id, team: r.team, scorerId: '', deleted: r.deleted })));
  const me = participants.find((p) => p.user_id === session?.user.id);
  const inWindow = m.status === 'ended' && !!m.ended_at && Date.now() < Date.parse(m.ended_at) + DAY;
  const isScorekeeper = m.scorekeeper_id === session?.user.id;
  const hasOpenDispute = (disputes.data ?? []).some((d) => d.status === 'open');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.match.summary }} />
      <Text style={styles.score}>
        {tr.teams.teamName.A} {score.A} – {score.B} {tr.teams.teamName.B}
      </Text>
      <GoalList
        goals={rows}
        disputes={disputes.data ?? []}
        canDispute={inWindow && me?.role === 'player' && me.attendance === 'going'}
        isScorekeeper={isScorekeeper}
        onDispute={setDisputing}
        onResolve={(id, action) => resolve.mutate({ id, action })}
      />
      {disputing ? (
        <View style={styles.box}>
          <TextInput placeholder={tr.disputes.notePlaceholder} value={note} onChangeText={setNote} style={styles.input} multiline />
          <View style={styles.row}>
            <Pressable style={styles.secondary} onPress={() => setDisputing(null)}>
              <Text>{tr.common.cancel}</Text>
            </Pressable>
            <Pressable style={styles.primary} onPress={() => raise.mutate()}>
              <Text style={styles.primaryText}>{tr.disputes.raise}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {isScorekeeper && hasOpenDispute && inWindow ? (
        <Pressable onPress={() => router.push(`/match/${matchId}/live`)}>
          <Text style={styles.link}>{tr.disputes.fixHint}</Text>
        </Pressable>
      ) : null}
      <MatchResults match={m} participants={participants} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  score: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  box: { gap: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, minHeight: 60 },
  row: { flexDirection: 'row', gap: 8 },
  primary: { flex: 1, backgroundColor: '#1e8449', borderRadius: 8, padding: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600' },
  secondary: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, alignItems: 'center' },
  link: { color: '#1e8449' },
});

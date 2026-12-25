import { useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { deleteCase, fetchCourt, openCase, startDefense, submitDefense, voteCase, type Verdict } from '@/api/court';
import { participantName } from '@/api/matches';
import { AccuseForm, CaseCard } from '@/components/Court';
import { PrimaryButton } from '@/components/Night';
import { useMatch } from '@/hooks/useMatch';
import { useSession } from '@/hooks/useSession';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

/** Mahkeme: suç duyurusu, 30 saniyelik savunma, jüri oyu ve karar. */
export default function CourtScreen() {
  const styles = useStyles();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const match = useMatch(matchId);
  // Başkasının oyu ve savunması ekran açıkken de gelsin.
  const court = useQuery({ queryKey: ['court', matchId], queryFn: () => fetchCourt(matchId), refetchInterval: 15_000 });
  const [accusing, setAccusing] = useState(false);
  const act = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onError: (e: Error) => Alert.alert(e.message),
    onSettled: () => court.refetch(),
  });

  if (!match.data || !court.data) {
    return (
      <>
        <Stack.Screen options={{ title: tr.court.title }} />
        <Text style={[styles.muted, { padding: 20 }]}>{court.isError ? tr.common.error : tr.common.loading}</Text>
      </>
    );
  }
  const { participants } = match.data;
  const nameOf = (id: string) => {
    const p = participants.find((x) => x.id === id);
    return p ? participantName(p) : '?';
  };
  const playing = participants.filter((p) => p.role === 'player' && p.attendance === 'going' && p.user_id);
  const me = playing.find((p) => p.user_id === session?.user.id);
  const myCases = court.data.filter((c) => c.role === 'accuser').length;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.court.title }} />
      <Text style={styles.muted}>{tr.court.intro}</Text>
      {me && accusing ? (
        <AccuseForm
          players={playing.filter((p) => p.id !== me.id).map((p) => ({ id: p.id, name: participantName(p) }))}
          busy={act.isPending}
          onSubmit={(accused, charge) => act.mutate(() => openCase(matchId, accused, charge), { onSuccess: () => setAccusing(false) })}
        />
      ) : me && myCases < 2 ? (
        <PrimaryButton label={tr.court.open} onPress={() => setAccusing(true)} />
      ) : null}
      {court.data.length === 0 ? <Text style={styles.muted}>{tr.court.empty}</Text> : null}
      {court.data.map((c) => (
        <CaseCard
          key={c.id}
          c={c}
          nameOf={nameOf}
          busy={act.isPending}
          onStart={() => act.mutate(() => startDefense(c.id))}
          onDefend={(text) => act.mutate(() => submitDefense(c.id, text))}
          onVote={(v: Verdict) => act.mutate(() => voteCase(c.id, v))}
          onDelete={() =>
            Alert.alert(tr.court.remove, tr.court.removeConfirm, [
              { text: tr.common.cancel, style: 'cancel' },
              { text: tr.court.remove, style: 'destructive', onPress: () => act.mutate(() => deleteCase(c.id)) },
            ])
          }
        />
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((night) => ({
  container: { padding: 20, gap: 16, paddingBottom: 60 },
  muted: { color: night.textMuted, fontSize: 14, lineHeight: 20 },
}));

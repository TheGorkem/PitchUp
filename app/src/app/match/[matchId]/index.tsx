import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { addGuest, participantName, removeParticipant, setAttendance, type AttendanceChoice, type Participant } from '@/api/matches';
import { useMatch } from '@/hooks/useMatch';
import { useSession } from '@/hooks/useSession';
import { formatDateTime, formatTime } from '@/lib/format';
import { Pitch } from '@/components/Pitch';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { defaultFormation } from '@/domain/formations';
import { matchPhase } from '@/domain/score';

export default function MatchDetail() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const q = useMatch(matchId);
  const [guest, setGuest] = useState('');
  const onError = (e: Error) => Alert.alert(e.message);
  const attend = useMutation({ mutationFn: (c: AttendanceChoice) => setAttendance(matchId, c), onError, onSuccess: () => q.refetch() });
  const addG = useMutation({ mutationFn: () => addGuest(matchId, guest), onError, onSuccess: () => { setGuest(''); q.refetch(); } });
  const remove = useMutation({ mutationFn: removeParticipant, onError, onSuccess: () => q.refetch() });

  if (!q.data) return <Stack.Screen options={{ title: '' }} />;
  const { match, participants, canManage } = q.data;
  const playing = participants.filter((p) => p.attendance === 'going' && p.role !== 'spectator');
  const waitlist = participants.filter((p) => p.attendance === 'waitlist');
  const spectators = participants.filter((p) => p.role === 'spectator');
  const me = participants.find((p) => p.user_id === session?.user.id);
  const myStatus = me ? (me.role === 'spectator' ? 'spectator' : me.attendance) : null;
  const phase = matchPhase(match);
  const iPlayed = me?.role === 'player' && me.attendance === 'going';
  const hasTeams = playing.some((p) => p.team);

  const person = (p: Participant) => (
    <View key={p.id} style={styles.person}>
      <Text>
        {participantName(p)}
        {p.role === 'guest' ? ` (${tr.match.guest})` : ''}
      </Text>
      {canManage && match.status === 'planned' && p.user_id !== session?.user.id ? (
        <Pressable onPress={() => remove.mutate(p.id)}>
          <Text style={styles.link}>{tr.match.remove}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: match.venue_name }} />
      <Text style={styles.when}>
        {formatDateTime(match.starts_at)} – {formatTime(match.ends_at)}
      </Text>
      <Text style={styles.venue}>{match.venue_name}</Text>
      {match.venue_address ? <Text>{match.venue_address}</Text> : null}
      {match.map_url ? (
        <Pressable onPress={() => Linking.openURL(match.map_url!)}>
          <Text style={styles.link}>{tr.match.openMap}</Text>
        </Pressable>
      ) : null}
      {match.fee_note ? <Text>{match.fee_note}</Text> : null}

      {match.status === 'planned' ? (
        <>
          {myStatus ? <Text style={styles.status}>{tr.match.myStatus[myStatus]}</Text> : null}
          <View style={styles.row}>
            {(['going', 'not_going', 'spectator'] as const).map((c) => (
              <Pressable key={c} disabled={attend.isPending} onPress={() => attend.mutate(c)} style={[styles.choice, myStatus === c && styles.choiceOn]}>
                <Text>{c === 'going' ? tr.match.going : c === 'not_going' ? tr.match.notGoing : tr.match.spectator}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {hasTeams ? (
        <>
          <Text style={styles.h}>{tr.match.teams}</Text>
          {(['A', 'B'] as const).map((t) => (
            <View key={t} style={{ gap: 4 }}>
              <Text style={{ fontWeight: '700', color: TEAM_COLORS[t] }}>{tr.teams.teamName[t]}</Text>
              <Pitch
                formation={(t === 'A' ? match.formation_a : match.formation_b) ?? defaultFormation(match.players_per_team)}
                color={TEAM_COLORS[t]}
                players={playing.filter((p) => p.team === t).map((p) => ({ id: p.id, name: participantName(p), slot: p.slot }))}
              />
            </View>
          ))}
          {playing.some((p) => !p.team) ? (
            <Text>
              {tr.match.unassigned}: {playing.filter((p) => !p.team).map(participantName).join(', ')}
            </Text>
          ) : null}
        </>
      ) : null}

      <Text style={styles.h}>{tr.match.roster(playing.length, match.players_per_team * 2)}</Text>
      {playing.map(person)}
      {waitlist.length ? <Text style={styles.h}>{tr.match.waitlist}</Text> : null}
      {waitlist.map(person)}
      {spectators.length ? <Text style={styles.h}>{tr.match.spectators}</Text> : null}
      {spectators.map(person)}

      {canManage && match.status === 'planned' ? (
        <View style={styles.row}>
          <TextInput placeholder={tr.match.guestPlaceholder} value={guest} onChangeText={setGuest} style={styles.input} />
          <Pressable disabled={!guest.trim()} onPress={() => addG.mutate()} style={styles.button}>
            <Text style={styles.buttonText}>{tr.match.addGuest}</Text>
          </Pressable>
        </View>
      ) : null}

      {canManage && match.status === 'planned' ? (
        <Pressable style={styles.button} onPress={() => router.push(`/match/${matchId}/teams`)}>
          <Text style={styles.buttonText}>{tr.match.buildTeams}</Text>
        </Pressable>
      ) : null}
      {phase === 'enterScore' && canManage ? (
        <Pressable style={styles.button} onPress={() => router.push(`/match/${matchId}/score`)}>
          <Text style={styles.buttonText}>{tr.match.enterScore}</Text>
        </Pressable>
      ) : null}
      {phase === 'pending' || phase === 'rating' ? (
        <Pressable style={styles.button} onPress={() => router.push(`/match/${matchId}/approve`)}>
          <Text style={styles.buttonText}>{tr.match.approveScore}</Text>
        </Pressable>
      ) : null}
      {phase === 'rating' && iPlayed ? (
        <Pressable style={styles.button} onPress={() => router.push(`/match/${matchId}/rate`)}>
          <Text style={styles.buttonText}>{tr.match.rate}</Text>
        </Pressable>
      ) : null}
      {phase === 'rating' || phase === 'results' ? (
        <Pressable style={styles.button} onPress={() => router.push(`/match/${matchId}/summary`)}>
          <Text style={styles.buttonText}>{tr.match.summary}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8 },
  when: { fontSize: 18, fontWeight: '700' },
  venue: { fontSize: 16 },
  link: { color: '#1e8449' },
  status: { marginTop: 8, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  choice: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, alignItems: 'center' },
  choiceOn: { backgroundColor: '#d5f5e3', borderColor: '#1e8449' },
  h: { fontSize: 17, fontWeight: '700', marginTop: 12 },
  person: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  button: { backgroundColor: '#1e8449', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
});

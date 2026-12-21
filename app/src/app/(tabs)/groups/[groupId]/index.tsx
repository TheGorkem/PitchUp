import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { inviteUrl, setMemberRole } from '@/api/groups';
import { useGroup } from '@/hooks/useGroups';
import { useSession } from '@/hooks/useSession';
import { formatDateTime } from '@/lib/format';
import { fetchLeaderboard } from '@/api/stats';
import { Leaderboard } from '@/components/Stats';

export default function GroupScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { session } = useSession();
  const q = useGroup(groupId);
  const qc = useQueryClient();
  const board = useQuery({ queryKey: ['leaderboard', groupId], queryFn: () => fetchLeaderboard(groupId) });
  const promote = useMutation({
    mutationFn: (userId: string) => setMemberRole(groupId, userId, 'admin'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['group', groupId] }),
    onError: (e: Error) => Alert.alert(e.message),
  });
  if (!q.data) return <Stack.Screen options={{ title: '' }} />;
  const { group, members, matches, pastMatches } = q.data;
  const iAmAdmin = members.some((m) => m.user_id === session?.user.id && m.role === 'admin');

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: group.name }} />
      <View style={styles.actions}>
        <Pressable
          style={styles.button}
          onPress={() => Share.share({ message: tr.groups.inviteMessage(group.name, inviteUrl(group.invite_code)) })}>
          <Text style={styles.buttonText}>{tr.groups.invite}</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => router.push({ pathname: '/match/new', params: { groupId } })}>
          <Text style={styles.buttonText}>{tr.groups.newMatch}</Text>
        </Pressable>
      </View>

      <Text style={styles.h}>{tr.groups.upcoming}</Text>
      {matches.length === 0 ? <Text style={styles.muted}>{tr.groups.noUpcoming}</Text> : null}
      {matches.map((m) => (
        <Pressable key={m.id} style={styles.row} onPress={() => router.push(`/match/${m.id}`)}>
          <Text style={styles.bold}>{formatDateTime(m.starts_at)}</Text>
          <Text>{m.venue_name}</Text>
        </Pressable>
      ))}

      {pastMatches.length > 0 ? <Text style={styles.h}>{tr.groups.past}</Text> : null}
      {pastMatches.map((m) => (
        <Pressable key={m.id} style={styles.row} onPress={() => router.push(`/match/${m.id}`)}>
          <Text style={styles.bold}>{formatDateTime(m.starts_at)}</Text>
          <Text>{m.venue_name}</Text>
        </Pressable>
      ))}

      {board.data && board.data.length > 0 ? (
        <>
          <Text style={styles.h}>{tr.groups.leaderboard}</Text>
          <Leaderboard rows={board.data} />
        </>
      ) : null}

      <Text style={styles.h}>{tr.groups.members}</Text>
      {members.map((m) => (
        <View key={m.user_id} style={[styles.row, styles.memberRow]}>
          <Text>
            {m.profiles?.display_name}
            {m.role === 'admin' ? ` · ${tr.groups.admin}` : ''}
          </Text>
          {iAmAdmin && m.role !== 'admin' ? (
            <Pressable onPress={() => promote.mutate(m.user_id)}>
              <Text style={styles.link}>{tr.groups.makeAdmin}</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8 },
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, backgroundColor: '#1e8449', borderRadius: 8, padding: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  h: { fontSize: 18, fontWeight: '700', marginTop: 16 },
  muted: { color: '#555' },
  row: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc' },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bold: { fontWeight: '600' },
  link: { color: '#1e8449' },
});

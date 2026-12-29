import { useRef, type ComponentRef } from 'react';
import { Alert, Pressable, ScrollView, Text } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { makeStyles, radius } from '@/theme';
import { participantName } from '@/api/matches';
import { fetchGroupRatings, saveTeams } from '@/api/teams';
import { useMatch } from '@/hooks/useMatch';
import { useGroupCards } from '@/hooks/useGroupCards';
import { useSession } from '@/hooks/useSession';
import { captainSide, saveMyTeam, setCaptains } from '@/api/captains';
import { TeamBuilder, type Assignment, type Captains, type SlotAssignment } from '@/components/TeamBuilder';

export default function TeamsScreen() {
  const styles = useStyles();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const q = useMatch(matchId);
  const cards = useGroupCards(q.data?.match.group_id);
  const groupId = q.data?.match.group_id;
  const ratings = useQuery({ queryKey: ['ratings', groupId], queryFn: () => fetchGroupRatings(groupId!), enabled: !!groupId });
  const { session } = useSession();
  const save = useMutation({
    mutationFn: async ({ a, fa, fb, c }: { a: Assignment[]; fa: string; fb: string; c: Captains }) => {
      await saveTeams(matchId, a, fa, fb);
      await setCaptains(matchId, c);
    },
    onSuccess: () => {
      Alert.alert(tr.teams.saved);
      router.back();
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  const saveMine = useMutation({
    mutationFn: ({ f, slots }: { f: string; slots: SlotAssignment[] }) => saveMyTeam(matchId, f, slots),
    onSuccess: () => {
      Alert.alert(tr.captain.saved);
      router.back();
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  const scrollGesture = useNativeGesture({ disallowInterruption: true, shouldCancelWhenOutside: false });
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const view = useRef({ y: 0, content: 0, height: 0 });
  const scrollBy = (dy: number) => {
    const v = view.current;
    const next = Math.min(Math.max(v.content - v.height, 0), Math.max(Math.min(v.y, 0), v.y + dy));
    if (next === v.y) return;
    v.y = next;
    scrollRef.current?.scrollTo({ y: next, animated: false });
  };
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
      hasAccount: !!p.user_id,
    }));
  const open = !match.teams_locked && match.status === 'planned';
  const myCaptainSide = open && !canManage ? captainSide(match, participants, session?.user.id) : null;
  return (
    <GestureDetector gesture={scrollGesture}>
    <ScrollView
      ref={scrollRef}
      contentInsetAdjustmentBehavior="automatic"
      scrollEventThrottle={16}
      onScroll={(e) => (view.current.y = e.nativeEvent.contentOffset.y)}
      onLayout={(e) => (view.current.height = e.nativeEvent.layout.height)}
      onContentSizeChange={(_, h) => (view.current.content = h)}>
      <Stack.Screen options={{ title: myCaptainSide ? tr.captain.arrange : tr.teams.title }} />
      <TeamBuilder
        players={players}
        playersPerTeam={match.players_per_team}
        groupMean={ratings.data.mean}
        editable={canManage && open}
        initialFormations={{ A: match.formation_a, B: match.formation_b }}
        saving={save.isPending || saveMine.isPending}
        onSave={(a, fa, fb, c) => save.mutate({ a, fa, fb, c })}
        captains={{ A: match.captain_a, B: match.captain_b }}
        captainOf={myCaptainSide}
        scroll={{ gesture: scrollGesture, by: scrollBy }}
        onSaveMyTeam={(f, slots) => saveMine.mutate({ f, slots })}
      />
      {players.some((p) => p.team) ? (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/match/${matchId}/share?kind=lineup`)} style={styles.share}>
          <Text style={styles.shareText}>{tr.share.lineup}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
    </GestureDetector>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  share: { ...glass, borderRadius: radius.pill, height: 52, marginHorizontal: 16, marginBottom: 32, alignItems: 'center', justifyContent: 'center' },
  shareText: { color: night.text, fontWeight: '600', fontSize: 16 },
}));

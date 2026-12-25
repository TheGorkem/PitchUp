import { ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SymbolView } from 'expo-symbols';
import { fetchTournaments } from '@/api/tournaments';
import { useGroup } from '@/hooks/useGroups';
import { useSession } from '@/hooks/useSession';
import { FadeInItem, GlassCard, PressScale, PrimaryButton } from '@/components/Night';
import { tr } from '@/i18n/tr';
import { makeStyles, useTheme } from '@/theme';

export default function TournamentList() {
  const { night } = useTheme();
  const styles = useStyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { session } = useSession();
  const group = useGroup(groupId);
  const list = useQuery({ queryKey: ['tournaments', groupId], queryFn: () => fetchTournaments(groupId) });
  const iAmAdmin = (group.data?.members ?? []).some((m) => m.user_id === session?.user.id && m.role === 'admin');
  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.tournament.list }} />
      {iAmAdmin ? <PrimaryButton label={tr.tournament.create} onPress={() => router.push(`/groups/${groupId}/tournaments/new`)} /> : null}
      {list.isSuccess && list.data.length === 0 ? <Text style={styles.muted}>{tr.tournament.empty}</Text> : null}
      {(list.data ?? []).map((t, i) => (
        <FadeInItem key={t.id} index={i}>
          <PressScale onPress={() => router.push(`/groups/${groupId}/tournaments/${t.id}`)}>
            <GlassCard style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{t.name}</Text>
                <Text style={styles.muted}>{tr.tournament.format[t.format]}</Text>
              </View>
              <SymbolView name="chevron.right" tintColor={night.green} size={16} />
            </GlassCard>
          </PressScale>
        </FadeInItem>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((night) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 14 },
}));

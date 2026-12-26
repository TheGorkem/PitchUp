import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchBlockedProfiles, unblockUser } from '@/api/safety';
import { BLOCKS_KEY, useBlocks } from '@/hooks/useBlocks';
import { useMyGroups } from '@/hooks/useGroups';
import { useSession } from '@/hooks/useSession';
import { GlassCard } from '@/components/Night';
import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n/tr';
import { fetchMyStats } from '@/api/stats';
import { StatsCard } from '@/components/Stats';
import { deleteMyAccount } from '@/api/account';
import { ThemePicker } from '@/components/ThemePicker';
import { makeStyles, radius, useTheme } from '@/theme';

export default function Profile() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const q = useQuery({ queryKey: ['my-stats'], queryFn: fetchMyStats });
  const rows = q.data ?? [];
  const groups = useMyGroups();
  const uid = useSession().session?.user.id;
  const qc = useQueryClient();
  const { blocked } = useBlocks();
  const ids = [...blocked].sort();
  const blockedPeople = useQuery({ queryKey: ['blocked-profiles', ids], queryFn: () => fetchBlockedProfiles(ids), enabled: ids.length > 0 });
  const unblock = useMutation({ mutationFn: unblockUser, onSuccess: () => qc.invalidateQueries({ queryKey: BLOCKS_KEY }) });
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 20, gap: 14 }}>
      {groups.isSuccess && groups.data.length === 0 ? (
        <GlassCard style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>{tr.cards.myCard}</Text>
          <Text style={{ color: night.textMuted, lineHeight: 21 }}>{tr.cards.needGroup}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/groups')} style={[styles.action, primaryGlow, { backgroundColor: night.greenSolid }]}>
            <Text style={[styles.actionText, { color: '#fff' }]}>{tr.cards.goGroups}</Text>
          </Pressable>
        </GlassCard>
      ) : null}
      {(groups.data ?? []).map((g) => {
        // İstatistik satırı ilk kesinleşen maçtan sonra oluşur; kart ondan önce de açılabilmeli.
        const r = rows.find((x) => x.group_id === g.id);
        return (
          <View key={g.id} style={{ gap: 8 }}>
            {r ? <StatsCard title={g.name} stats={{ ...r, rating: r.rating === null ? null : Number(r.rating), last5: r.last5.map(Number) }} /> : null}
            {uid ? (
              <Pressable accessibilityRole="button" onPress={() => router.push(`/card/${g.id}/${uid}`)} style={[glass, styles.action]}>
                <Text style={[styles.actionText, { color: night.green }]}>{`${tr.cards.myCard} · ${g.name}`}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      <Pressable onPress={() => router.push('/profile-edit')} style={[glass, styles.action]}>
        <Text style={[styles.actionText, { color: night.green }]}>{tr.profile.editTitle}</Text>
      </Pressable>
      <ThemePicker />
      {ids.length && blockedPeople.data?.length ? (
        <GlassCard style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>{tr.safety.blockedList}</Text>
          {blockedPeople.data.map((b) => (
            <View key={b.id} style={styles.blockRow}>
              <Text style={styles.blockName}>{b.display_name}</Text>
              <Pressable accessibilityRole="button" onPress={() => unblock.mutate(b.id)}>
                <Text style={{ color: night.green, fontWeight: '600' }}>{tr.safety.unblock}</Text>
              </Pressable>
            </View>
          ))}
        </GlassCard>
      ) : null}
      <Pressable onPress={() => supabase.auth.signOut()} style={[glass, styles.action]}>
        <Text style={styles.actionText}>{tr.auth.signOut}</Text>
      </Pressable>
      <Pressable
        style={styles.action}
        onPress={() =>
          Alert.alert(tr.auth.deleteAccount, tr.auth.deleteConfirm, [
            { text: tr.common.cancel, style: 'cancel' },
            { text: tr.auth.deleteAccount, style: 'destructive', onPress: () => deleteMyAccount().catch((e: Error) => Alert.alert(e.message)) },
          ])
        }>
        <Text style={[styles.actionText, { color: night.danger }]}>{tr.auth.deleteAccount}</Text>
      </Pressable>
    </ScrollView>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  action: { borderRadius: radius.pill, height: 52, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: night.text, fontSize: 16, fontWeight: '600' },
  sectionTitle: { color: night.text, fontSize: 17, fontWeight: '700' },
  blockRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  blockName: { color: night.textSecondary, fontSize: 15 },
}));

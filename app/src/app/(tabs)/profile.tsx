import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchBlockedProfiles, unblockUser } from '@/api/safety';
import { BLOCKS_KEY, useBlocks } from '@/hooks/useBlocks';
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
  const qc = useQueryClient();
  const { blocked } = useBlocks();
  const ids = [...blocked].sort();
  const blockedPeople = useQuery({ queryKey: ['blocked-profiles', ids], queryFn: () => fetchBlockedProfiles(ids), enabled: ids.length > 0 });
  const unblock = useMutation({ mutationFn: unblockUser, onSuccess: () => qc.invalidateQueries({ queryKey: BLOCKS_KEY }) });
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 20, gap: 14 }}>
      {q.isSuccess && rows.length === 0 ? <Text style={{ color: night.textMuted }}>{tr.stats.noGroup}</Text> : null}
      {rows.map((r) => (
        <View key={r.group_id} style={{ gap: 8 }}>
          <StatsCard
            title={r.groups?.name}
            stats={{ ...r, rating: r.rating === null ? null : Number(r.rating), last5: r.last5.map(Number) }}
          />
          <Pressable onPress={() => router.push(`/card/${r.group_id}/${r.user_id}`)} style={[glass, styles.action]}>
            <Text style={[styles.actionText, { color: night.green }]}>{`${tr.cards.myCard} · ${r.groups?.name ?? ''}`}</Text>
          </Pressable>
        </View>
      ))}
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

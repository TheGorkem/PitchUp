import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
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
}));

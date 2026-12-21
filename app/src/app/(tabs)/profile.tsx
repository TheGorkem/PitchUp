import { Alert, Pressable, ScrollView, Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n/tr';
import { fetchMyStats } from '@/api/stats';
import { StatsCard } from '@/components/Stats';
import { deleteMyAccount } from '@/api/account';

export default function Profile() {
  const q = useQuery({ queryKey: ['my-stats'], queryFn: fetchMyStats });
  const rows = q.data ?? [];
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 12 }}>
      {q.isSuccess && rows.length === 0 ? <Text style={{ color: '#555' }}>{tr.stats.noGroup}</Text> : null}
      {rows.map((r) => (
        <StatsCard
          key={r.group_id}
          title={r.groups?.name}
          stats={{ ...r, rating: r.rating === null ? null : Number(r.rating), last5: r.last5.map(Number) }}
        />
      ))}
      <Pressable onPress={() => supabase.auth.signOut()} style={{ paddingVertical: 12 }}>
        <Text style={{ color: '#c0392b' }}>{tr.auth.signOut}</Text>
      </Pressable>
      <Pressable
        style={{ paddingVertical: 12 }}
        onPress={() =>
          Alert.alert(tr.auth.deleteAccount, tr.auth.deleteConfirm, [
            { text: tr.common.cancel, style: 'cancel' },
            { text: tr.auth.deleteAccount, style: 'destructive', onPress: () => deleteMyAccount().catch((e: Error) => Alert.alert(e.message)) },
          ])
        }>
        <Text style={{ color: '#c0392b' }}>{tr.auth.deleteAccount}</Text>
      </Pressable>
    </ScrollView>
  );
}

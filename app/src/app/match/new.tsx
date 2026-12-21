import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView } from 'react-native';
import { MatchForm } from '@/components/MatchForm';
import { createMatch } from '@/api/matches';
import { tr } from '@/i18n/tr';

export default function NewMatch() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: (m: Parameters<typeof createMatch>[1]) => createMatch(groupId, m),
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: ['group', groupId] });
      router.replace(`/match/${m.id}`);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.match.newTitle }} />
      <MatchForm onSubmit={(m) => create.mutate(m)} saving={create.isPending} />
    </ScrollView>
  );
}

import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { joinGroup } from '@/api/groups';
import { useTheme } from '@/theme';

export default function JoinScreen() {
  const { nightText } = useTheme();
  const { code } = useLocalSearchParams<{ code: string }>();
  const qc = useQueryClient();
  const join = useMutation({
    mutationFn: joinGroup,
    onSuccess: (g) => {
      qc.invalidateQueries({ queryKey: ['groups'] });
      router.replace(`/groups/${g.id}`);
    },
  });
  useEffect(() => {
    if (code) join.mutate(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 }}>
      <Stack.Screen options={{ title: '' }} />
      {join.isError ? <Text style={nightText}>{join.error.message}</Text> : <ActivityIndicator />}
      {join.isError ? null : <Text style={nightText}>{tr.groups.joining}</Text>}
    </View>
  );
}

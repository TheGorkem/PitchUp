import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { createGroup } from '@/api/groups';
import { useMyGroups } from '@/hooks/useGroups';

export default function Groups() {
  const groups = useMyGroups();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const create = useMutation({
    mutationFn: createGroup,
    onSuccess: (g) => {
      setName('');
      qc.invalidateQueries({ queryKey: ['groups'] });
      router.push(`/groups/${g.id}`);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: tr.groups.title }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={groups.data ?? []}
        keyExtractor={(g) => g.id}
        ListEmptyComponent={groups.isPending ? undefined : <Text style={styles.empty}>{tr.groups.empty}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/groups/${item.id}`)}>
            <Text style={styles.name}>{item.name}</Text>
          </Pressable>
        )}
      />
      <View style={styles.create}>
        <TextInput placeholder={tr.groups.namePlaceholder} value={name} onChangeText={setName} style={styles.input} maxLength={50} />
        <Pressable
          accessibilityRole="button"
          disabled={!name.trim() || create.isPending}
          onPress={() => create.mutate(name.trim())}
          style={styles.button}>
          <Text style={styles.buttonText}>{tr.groups.create}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  empty: { color: '#555', marginTop: 24, textAlign: 'center' },
  row: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc' },
  name: { fontSize: 17, fontWeight: '600' },
  create: { flexDirection: 'row', gap: 8, paddingTop: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  button: { backgroundColor: '#1e8449', borderRadius: 8, paddingHorizontal: 14, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});

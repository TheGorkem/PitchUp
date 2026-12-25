import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { createGroup } from '@/api/groups';
import { useMyGroups } from '@/hooks/useGroups';
import { Avatar, FadeInItem, PressScale } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';

export default function Groups() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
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
  const canCreate = !!name.trim() && !create.isPending;
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: tr.groups.title }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.list}
        data={groups.data ?? []}
        keyExtractor={(g) => g.id}
        ListEmptyComponent={groups.isPending ? undefined : <Text style={styles.empty}>{tr.groups.empty}</Text>}
        renderItem={({ item, index }) => (
          <FadeInItem index={index}>
            <PressScale onPress={() => router.push(`/groups/${item.id}`)} style={[glass, styles.row]}>
              <Avatar name={item.name} id={item.id} size={44} />
              <Text style={styles.name}>{item.name}</Text>
              <SymbolView name="chevron.right" tintColor={night.textFaint} size={14} />
            </PressScale>
          </FadeInItem>
        )}
      />
      <View style={styles.create}>
        <View style={[glass, styles.inputWrap]}>
          <TextInput
            placeholder={tr.groups.namePlaceholder}
            placeholderTextColor={night.textFaint}
            value={name}
            onChangeText={setName}
            style={styles.input}
            maxLength={50}
            keyboardAppearance="dark"
          />
          <Pressable
            accessibilityRole="button"
            disabled={!canCreate}
            onPress={() => create.mutate(name.trim())}
            style={[styles.button, canCreate ? primaryGlow : styles.buttonOff]}>
            <Text style={[styles.buttonText, !canCreate && { color: night.textMuted }]}>{tr.groups.create}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  list: { padding: 20, gap: 12 },
  empty: { color: night.textMuted, marginTop: 24, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  row: { borderRadius: radius.row, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { flex: 1, color: night.text, fontSize: 17, fontWeight: '600' },
  create: { paddingHorizontal: 20, paddingVertical: 12 },
  inputWrap: { borderRadius: radius.pill, height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, gap: 8 },
  input: { flex: 1, color: night.text, fontSize: 16 },
  button: { height: 44, borderRadius: radius.pill, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: night.greenSolid },
  buttonOff: { backgroundColor: night.fill },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
}));

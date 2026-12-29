import { type ComponentRef, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { createGroup } from '@/api/groups';
import { useMyGroups } from '@/hooks/useGroups';
import { Avatar, FadeInItem, PressScale } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';

export default function Groups() {
  const { night, glass, primaryGlow, mode } = useTheme();
  const styles = useStyles();
  const groups = useMyGroups();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const create = useMutation({
    // Bağlantı yok sanılırsa istek sessizce beklemesin, hata görünsün.
    networkMode: 'always',
    mutationFn: createGroup,
    onSuccess: (g) => {
      setName('');
      qc.invalidateQueries({ queryKey: ['groups'] });
      router.push(`/groups/${g.id}`);
    },
    onError: (e: Error) => Alert.alert(e.message),
  });
  const submit = () => {
    if (create.isPending) return;
    if (name.trim()) create.mutate(name.trim());
    else {
      Alert.alert(tr.groups.nameRequired);
      input.current?.focus();
    }
  };
  // Form listenin üstünde: altta dururken klavye hem alanı hem düğmeyi örtüyordu.
  const form = (
    <View style={[glass, styles.inputWrap]}>
      <TextInput
        ref={input}
        accessibilityLabel={tr.groups.namePlaceholder}
        placeholder={tr.groups.namePlaceholder}
        placeholderTextColor={night.textFaint}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        returnKeyType="done"
        style={styles.input}
        maxLength={50}
        keyboardAppearance={mode}
      />
      <Pressable accessibilityRole="button" disabled={create.isPending} onPress={submit} style={[styles.button, primaryGlow, create.isPending && { opacity: 0.5 }]}>
        <Text style={styles.buttonText}>{create.isPending ? tr.groups.creating : tr.groups.create}</Text>
      </Pressable>
    </View>
  );
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: tr.groups.title }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={form}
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
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  list: { padding: 20, gap: 12 },
  empty: { color: night.textMuted, marginTop: 24, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  row: { borderRadius: radius.row, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { flex: 1, color: night.text, fontSize: 17, fontWeight: '600' },
  inputWrap: { borderRadius: radius.pill, height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, gap: 8 },
  input: { flex: 1, minWidth: 0, color: night.text, fontSize: 16 },
  button: { height: 44, borderRadius: radius.pill, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: night.greenSolid },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
}));

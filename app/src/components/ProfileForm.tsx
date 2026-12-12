import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { validateProfile, type ProfileInput } from '@/domain/profile';
import type { Position } from '@/domain/types';

const POSITIONS: Position[] = ['gk', 'def', 'mid', 'fwd'];

type Props = { initial?: Partial<ProfileInput>; onSave: (p: ProfileInput) => void; saving?: boolean };

export function ProfileForm({ initial, onSave, saving }: Props) {
  const [displayName, setDisplayName] = useState(initial?.displayName ?? '');
  const [position, setPosition] = useState<Position | null>(initial?.position ?? null);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const result = validateProfile({ displayName, position });
    if (!result.ok) {
      setError(result.errors.displayName === 'too_long' ? tr.profile.nameTooLong : tr.profile.nameRequired);
      return;
    }
    setError(null);
    onSave({ displayName: displayName.trim(), position });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{tr.profile.nameLabel}</Text>
      <TextInput
        accessibilityLabel={tr.profile.nameLabel}
        placeholder={tr.profile.namePlaceholder}
        value={displayName}
        onChangeText={setDisplayName}
        style={styles.input}
        maxLength={40}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.label}>{tr.profile.positionLabel}</Text>
      <View style={styles.row}>
        {POSITIONS.map((p) => (
          <Pressable
            key={p}
            accessibilityRole="radio"
            accessibilityState={{ selected: position === p }}
            onPress={() => setPosition(position === p ? null : p)}
            style={[styles.chip, position === p && styles.chipOn]}>
            <Text>{tr.profile.positions[p]}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" disabled={saving} onPress={submit} style={styles.button}>
        <Text style={styles.buttonText}>{tr.common.save}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, padding: 16 },
  label: { fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  error: { color: '#c0392b' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipOn: { backgroundColor: '#d5f5e3', borderColor: '#1e8449' },
  button: { backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});

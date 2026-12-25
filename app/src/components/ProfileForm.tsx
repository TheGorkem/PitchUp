import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { validateProfile, type ProfileInput } from '@/domain/profile';
import type { Position } from '@/domain/types';
import { makeStyles, radius, useTheme } from '@/theme';

const POSITIONS: Position[] = ['gk', 'def', 'mid', 'fwd'];

type Props = { initial?: Partial<ProfileInput>; onSave: (p: ProfileInput) => void; saving?: boolean };

export function ProfileForm({ initial, onSave, saving }: Props) {
  const { night, nightText, mode } = useTheme();
  const styles = useStyles();
  const [displayName, setDisplayName] = useState(initial?.displayName ?? '');
  const [position, setPosition] = useState<Position | null>(initial?.position ?? null);
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [number, setNumber] = useState(initial?.shirtNumber ? String(initial.shirtNumber) : '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const shirtNumber = number.trim() === '' ? null : Number(number);
    const nick = nickname.trim() || null;
    const result = validateProfile({ displayName, position, nickname: nick, shirtNumber });
    if (!result.ok) {
      const e = result.errors;
      setError(
        e.displayName === 'too_long' ? tr.profile.nameTooLong
        : e.displayName ? tr.profile.nameRequired
        : e.nickname ? tr.profile.nicknameTooLong
        : tr.profile.numberRange,
      );
      return;
    }
    setError(null);
    onSave({ displayName: displayName.trim(), position, nickname: nick, shirtNumber });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{tr.profile.nameLabel}</Text>
      <TextInput placeholderTextColor={night.textFaint} keyboardAppearance={mode}
        accessibilityLabel={tr.profile.nameLabel}
        placeholder={tr.profile.namePlaceholder}
        value={displayName}
        onChangeText={setDisplayName}
        style={styles.input}
        maxLength={40}
      />
      <Text style={styles.label}>{tr.profile.nicknameLabel}</Text>
      <TextInput placeholderTextColor={night.textFaint}
        accessibilityLabel={tr.profile.nicknameLabel}
        placeholder={tr.profile.nicknamePlaceholder}
        value={nickname}
        onChangeText={setNickname}
        style={styles.input}
        maxLength={30}
      />
      <Text style={styles.label}>{tr.profile.numberLabel}</Text>
      <TextInput placeholderTextColor={night.textFaint}
        accessibilityLabel={tr.profile.numberLabel}
        placeholder="10"
        value={number}
        onChangeText={(t) => setNumber(t.replace(/[^0-9]/g, '').slice(0, 3))}
        keyboardType="number-pad"
        style={[styles.input, { width: 100 }]}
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
            <Text style={nightText}>{tr.profile.positions[p]}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" disabled={saving} onPress={submit} style={styles.button}>
        <Text style={styles.buttonText}>{tr.common.save}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { gap: 12, padding: 20 },
  label: { fontWeight: '600', color: night.textMuted, fontSize: 13 },
  input: { ...glass, borderRadius: radius.control, padding: 14, color: night.text, fontSize: 16 },
  error: { color: night.danger },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10 },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  button: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center', marginTop: 8, ...primaryGlow },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 17 },
}));

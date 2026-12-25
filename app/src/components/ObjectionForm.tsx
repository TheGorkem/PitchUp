import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ATTRS, type Attr } from '@/domain/cards';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { PrimaryButton } from './Night';

export type ObjectionInput = { attribute: Attr; note: string; suggested: number | null };

/** Geçici karta itiraz: özellik seç, not zorunlu, değer önerisi isteğe bağlı. */
export function ObjectionForm({ onSubmit, busy }: { onSubmit: (o: ObjectionInput) => void; busy?: boolean }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const [attribute, setAttribute] = useState<Attr>('pace');
  const [note, setNote] = useState('');
  const [suggest, setSuggest] = useState('');
  const n = Number(suggest);
  const suggested = suggest.trim() && Number.isInteger(n) && n >= 1 && n <= 99 ? n : null;
  const send = () => {
    if (!note.trim()) return;
    onSubmit({ attribute, note: note.trim(), suggested });
  };
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>{tr.cards.objectTitle}</Text>
      <View style={styles.chips}>
        {ATTRS.map((a) => (
          <Pressable key={a} accessibilityRole="button" onPress={() => setAttribute(a)}
            style={[styles.chip, a === attribute && styles.chipOn]}>
            <Text style={[styles.chipText, a === attribute && { color: night.bg }]}>{tr.cards.attrs[a]}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={[glass, styles.input]} placeholder={tr.cards.objectNote} placeholderTextColor={night.textFaint}
        keyboardAppearance="dark" value={note} onChangeText={setNote} maxLength={300} />
      <TextInput style={[glass, styles.input]} placeholder={tr.cards.objectSuggest} placeholderTextColor={night.textFaint}
        keyboardAppearance="dark" keyboardType="number-pad" value={suggest} onChangeText={setSuggest} maxLength={2} />
      <PrimaryButton label={tr.cards.objectSend} disabled={busy || !note.trim()} onPress={send} />
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: night.glassStrong },
  chipOn: { backgroundColor: night.green },
  chipText: { color: night.text, fontWeight: '600' },
  input: { borderRadius: radius.control, paddingHorizontal: 16, height: 50, color: night.text, fontSize: 16 },
}));

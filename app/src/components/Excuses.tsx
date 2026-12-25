import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard } from './Night';

type Props = {
  excuses: { id: string; name: string; body: string }[];
  /** Maçta oynadıysam kendi bahanem (yoksa boş metin); oynamadıysam null. */
  mine: string | null;
  busy?: boolean;
  onSave: (body: string) => void;
};

/** Bahane sözlüğü: hazır cümle seç ya da yaz; herkesin bahanesi altta. */
export function Excuses({ excuses, mine, busy, onSave }: Props) {
  const { night } = useTheme();
  const styles = useStyles();
  const [text, setText] = useState('');
  if (mine === null && !excuses.length) return null;
  return (
    <GlassCard style={{ gap: 12 }}>
      <Text style={styles.title}>{tr.excuses.title}</Text>
      {excuses.map((e) => (
        <View key={e.id} style={styles.quote}>
          <Text style={styles.body}>{`“${e.body}”`}</Text>
          <Text style={styles.muted}>{e.name}</Text>
        </View>
      ))}
      {mine !== null ? (
        <>
          <Text style={styles.muted}>{tr.excuses.hint}</Text>
          <View style={styles.chips}>
            {tr.excuses.presets.map((p) => {
              const on = mine === p;
              return (
                <Pressable key={p} accessibilityRole="button" accessibilityState={{ selected: on }} disabled={busy} onPress={() => onSave(p)}
                  style={[styles.chip, on && { backgroundColor: night.green }]}>
                  <Text style={[styles.chipText, on && { color: night.bg, fontWeight: '700' }]}>{p}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.inputRow}>
            <TextInput accessibilityLabel={tr.excuses.placeholder} placeholder={tr.excuses.placeholder} placeholderTextColor={night.textFaint}
              value={text} onChangeText={setText} maxLength={140} style={styles.input} />
            <Pressable accessibilityRole="button" disabled={busy || !text.trim()} onPress={() => { onSave(text.trim()); setText(''); }}
              style={[styles.send, (busy || !text.trim()) && { opacity: 0.5 }]}>
              <Text style={styles.sendText}>{tr.excuses.save}</Text>
            </Pressable>
          </View>
          {mine ? (
            <Pressable accessibilityRole="button" hitSlop={8} disabled={busy} onPress={() => onSave('')}>
              <Text style={styles.remove}>{tr.excuses.remove}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </GlassCard>
  );
}

const useStyles = makeStyles((night, glass) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13 },
  quote: { backgroundColor: night.fill, borderRadius: radius.control, padding: 12, gap: 4 },
  body: { color: night.text, fontSize: 16, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, backgroundColor: night.fill, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  inputRow: { gap: 8 },
  input: { ...glass, borderRadius: radius.control, paddingHorizontal: 14, height: 48, color: night.text, fontSize: 15 },
  send: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 46, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  remove: { color: night.danger, fontSize: 14, fontWeight: '600' },
}));

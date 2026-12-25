import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import type { ReportReason } from '@/api/safety';

const REASONS: ReportReason[] = ['abuse', 'fake', 'inappropriate_photo', 'cheating', 'other'];

type Props = { name: string; busy?: boolean; onSubmit: (r: { reason: ReportReason; note: string }) => void; onCancel: () => void };

export function ReportForm({ name, busy, onSubmit, onCancel }: Props) {
  const { night } = useTheme();
  const styles = useStyles();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>{tr.safety.reportTitle(name)}</Text>
      <Text style={styles.muted}>{tr.safety.reportHint}</Text>
      <View style={styles.row}>
        {REASONS.map((r) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ selected: reason === r }} onPress={() => setReason(r)}
            style={[styles.chip, reason === r && styles.chipOn]}>
            <Text style={[styles.chipText, reason === r && { color: night.text }]}>{tr.safety.reasons[r]}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput accessibilityLabel={tr.safety.noteLabel} placeholder={tr.safety.noteLabel} placeholderTextColor={night.textFaint}
        value={note} onChangeText={setNote} maxLength={500} multiline style={styles.input} />
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={onCancel} style={styles.cancel}>
          <Text style={styles.chipText}>{tr.common.cancel}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy || !reason} onPress={() => reason && onSubmit({ reason, note: note.trim() })}
          style={[styles.send, (!reason || busy) && { opacity: 0.5 }]}>
          <Text style={styles.sendText}>{tr.safety.send}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((night, glass) => ({
  title: { color: night.text, fontSize: 17, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { backgroundColor: night.orangeTint, borderColor: night.orange },
  chipText: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  input: { ...glass, borderRadius: radius.control, padding: 12, minHeight: 70, color: night.text, fontSize: 15, textAlignVertical: 'top' },
  cancel: { ...glass, borderRadius: radius.pill, paddingHorizontal: 18, height: 44, justifyContent: 'center' },
  send: { flex: 1, backgroundColor: night.danger, borderRadius: radius.pill, height: 44, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontSize: 15, fontWeight: '700' },
}));

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { ProgressBar } from '@/components/Night';

export type ApprovalRow = { id: string; name: string; decision: 'ok' | 'dispute' | null; note: string | null };
type Props = {
  scoreA: number;
  scoreB: number;
  submitterName: string;
  need: number;
  rows: ApprovalRow[];
  confirmed: boolean;
  /** Varsa bu kullanıcı onaylayabilir: kendi istatistik özeti. */
  myLine?: string;
  myDecision?: 'ok' | 'dispute' | null;
  onRespond?: (ok: boolean, note: string) => void;
  onEdit?: () => void;
  onRate?: () => void;
  saving?: boolean;
};

export function ScoreApproval({ scoreA, scoreB, submitterName, need, rows, confirmed, myLine, myDecision, onRespond, onEdit, onRate, saving }: Props) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const [disputing, setDisputing] = useState(false);
  const [note, setNote] = useState('');
  const okCount = rows.filter((r) => r.decision === 'ok').length;
  const label = (d: ApprovalRow['decision']) => (d === 'ok' ? tr.approve.approved : d === 'dispute' ? tr.approve.disputed : tr.approve.waiting);
  const color = (d: ApprovalRow['decision']) => (d === 'ok' ? night.green : d === 'dispute' ? night.danger : night.textMuted);

  return (
    <View style={styles.container}>
      <Text style={styles.sub}>{tr.approve.enteredBy(scoreA, scoreB, submitterName)}</Text>
      <View style={styles.card}>
        <View style={styles.between}>
          <Text style={styles.bold}>{confirmed ? tr.approve.confirmed : tr.approve.waitingTitle}</Text>
          <Text style={styles.muted}>{tr.approve.progress(okCount, need)}</Text>
        </View>
        <ProgressBar value={okCount / Math.max(need, 1)} />
        {!confirmed ? <Text style={styles.muted}>{tr.approve.rule}</Text> : null}
      </View>

      {myLine && onRespond && !confirmed ? (
        <View style={[styles.card, styles.ask]}>
          <Text style={styles.text}>{tr.approve.question(myLine)}</Text>
          {myDecision ? <Text style={styles.muted}>{tr.approve.you(myDecision)}</Text> : null}
          {disputing ? (
            <>
              <TextInput placeholder={tr.approve.notePlaceholder} placeholderTextColor={night.textFaint} keyboardAppearance="dark" value={note} onChangeText={setNote} style={styles.input} multiline maxLength={300} />
              <View style={styles.rowGap}>
                <Pressable style={styles.secondary} onPress={() => setDisputing(false)}>
                  <Text style={styles.text}>{tr.common.cancel}</Text>
                </Pressable>
                <Pressable
                  disabled={saving || !note.trim()}
                  style={[styles.danger, !note.trim() && styles.disabled]}
                  onPress={() => {
                    onRespond(false, note.trim());
                    setDisputing(false);
                  }}>
                  <Text style={styles.dangerText}>{tr.approve.sendDispute}</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.rowGap}>
              <Pressable disabled={saving} style={[styles.primary, primaryGlow]} onPress={() => onRespond(true, '')}>
                <Text style={styles.primaryText}>{tr.approve.ok}</Text>
              </Pressable>
              <Pressable disabled={saving} style={styles.secondaryDanger} onPress={() => setDisputing(true)}>
                <Text style={styles.dangerLabel}>{tr.approve.dispute}</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}

      <View style={styles.card}>
        {rows.map((r) => (
          <View key={r.id} style={styles.person}>
            <View style={styles.between}>
              <Text style={styles.bold}>{r.name}</Text>
              <Text style={{ color: color(r.decision), fontWeight: '600' }}>{label(r.decision)}</Text>
            </View>
            {r.note ? <Text style={styles.muted}>{r.note}</Text> : null}
          </View>
        ))}
      </View>

      {confirmed && onRate ? (
        <Pressable style={[styles.primary, styles.big, primaryGlow]} onPress={onRate}>
          <Text style={styles.primaryText}>{tr.approve.goRate}</Text>
        </Pressable>
      ) : null}
      {!confirmed && onEdit ? (
        <Pressable onPress={onEdit} style={styles.linkButton}>
          <Text style={styles.link}>{tr.approve.edit}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { padding: 20, gap: 14 },
  sub: { color: night.textMuted },
  text: { color: night.text, fontSize: 15 },
  card: { ...glass, borderRadius: radius.card, padding: 18, gap: 10 },
  ask: { backgroundColor: night.goldTint, borderColor: 'rgba(244,211,94,0.25)' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bold: { fontWeight: '700', color: night.text, fontSize: 16 },
  muted: { color: night.textMuted, fontSize: 13 },
  bar: { height: 8, borderRadius: 4, backgroundColor: night.line, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: night.green },
  person: { paddingVertical: 8, gap: 2, borderBottomWidth: 1, borderBottomColor: night.fill },
  rowGap: { flexDirection: 'row', gap: 10 },
  input: { ...glass, borderRadius: radius.control, padding: 12, minHeight: 72, color: night.text },
  primary: { flex: 1, backgroundColor: night.greenSolid, borderRadius: radius.pill, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  big: { flex: 0, minHeight: 56 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondary: { flex: 1, ...glass, borderRadius: radius.pill, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  secondaryDanger: { flex: 1, borderWidth: 1, borderColor: night.danger, borderRadius: radius.pill, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  danger: { flex: 1, backgroundColor: '#C2584A', borderRadius: radius.pill, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: '#fff', fontWeight: '700' },
  dangerLabel: { color: night.danger, fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.5 },
  linkButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  link: { color: night.green, fontWeight: '600' },
}));

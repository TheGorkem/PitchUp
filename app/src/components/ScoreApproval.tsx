import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';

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
  const [disputing, setDisputing] = useState(false);
  const [note, setNote] = useState('');
  const okCount = rows.filter((r) => r.decision === 'ok').length;
  const label = (d: ApprovalRow['decision']) => (d === 'ok' ? tr.approve.approved : d === 'dispute' ? tr.approve.disputed : tr.approve.waiting);
  const color = (d: ApprovalRow['decision']) => (d === 'ok' ? '#17784A' : d === 'dispute' ? '#B04A0A' : '#5B6B62');

  return (
    <View style={styles.container}>
      <Text style={styles.sub}>{tr.approve.enteredBy(scoreA, scoreB, submitterName)}</Text>
      <View style={styles.card}>
        <View style={styles.between}>
          <Text style={styles.bold}>{confirmed ? tr.approve.confirmed : tr.approve.waitingTitle}</Text>
          <Text style={styles.muted}>{tr.approve.progress(okCount, need)}</Text>
        </View>
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${Math.min(100, Math.round((okCount / Math.max(need, 1)) * 100))}%` }]} />
        </View>
        {!confirmed ? <Text style={styles.muted}>{tr.approve.rule}</Text> : null}
      </View>

      {myLine && onRespond && !confirmed ? (
        <View style={[styles.card, styles.ask]}>
          <Text>{tr.approve.question(myLine)}</Text>
          {myDecision ? <Text style={styles.muted}>{tr.approve.you(myDecision)}</Text> : null}
          {disputing ? (
            <>
              <TextInput placeholder={tr.approve.notePlaceholder} value={note} onChangeText={setNote} style={styles.input} multiline maxLength={300} />
              <View style={styles.rowGap}>
                <Pressable style={styles.secondary} onPress={() => setDisputing(false)}>
                  <Text>{tr.common.cancel}</Text>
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
              <Pressable disabled={saving} style={styles.primary} onPress={() => onRespond(true, '')}>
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
        <Pressable style={styles.primary} onPress={onRate}>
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

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14 },
  sub: { color: '#5B6B62' },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#DDE4DF', borderRadius: 16, padding: 14, gap: 8 },
  ask: { backgroundColor: '#FFF8E6', borderColor: '#EBD9A6' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bold: { fontWeight: '700' },
  muted: { color: '#5B6B62', fontSize: 13 },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#E4ECE6', overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#17784A' },
  person: { paddingVertical: 6, gap: 2 },
  rowGap: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, minHeight: 60, backgroundColor: '#fff' },
  primary: { flex: 1, backgroundColor: '#17784A', borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' },
  secondary: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryDanger: { flex: 1, borderWidth: 1, borderColor: '#B04A0A', borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  danger: { flex: 1, backgroundColor: '#B04A0A', borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: '#fff', fontWeight: '700' },
  dangerLabel: { color: '#B04A0A', fontWeight: '700' },
  disabled: { opacity: 0.5 },
  linkButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  link: { color: '#17784A', fontWeight: '600' },
});

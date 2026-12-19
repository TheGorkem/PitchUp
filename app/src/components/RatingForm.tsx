import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';

export type Ratee = { id: string; name: string };
export type RatingInput = { ratee_participant_id: string; score: number };

type Props = {
  ratees: Ratee[];
  onSubmit: (scores: RatingInput[], mvp: string | null) => void;
  submitted?: boolean;
  saving?: boolean;
  initialMvp?: string | null;
};

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function RatingForm({ ratees, onSubmit, submitted, saving, initialMvp = null }: Props) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [mvp, setMvp] = useState<string | null>(initialMvp);
  const chosen = ratees.filter((r) => scores[r.id] !== undefined).map((r) => ({ ratee_participant_id: r.id, score: scores[r.id] }));
  return (
    <View style={styles.container}>
      <Text style={styles.intro}>{tr.rate.intro}</Text>
      <Text style={styles.muted}>{tr.rate.skipHint}</Text>
      {ratees.map((r) => (
        <View key={r.id} style={styles.ratee}>
          <Text style={styles.name}>{r.name}</Text>
          <View style={styles.scale}>
            {SCORES.map((n) => (
              <Pressable
                key={n}
                accessibilityLabel={`${r.name}: ${n}`}
                onPress={() => setScores((s) => ({ ...s, [r.id]: n }))}
                style={[styles.score, scores[r.id] === n && styles.scoreOn]}>
                <Text style={scores[r.id] === n ? styles.scoreTextOn : undefined}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <View style={styles.ratee}>
        <Text style={styles.name}>{tr.rate.mvpTitle}</Text>
        <Text style={styles.muted}>{tr.rate.mvpHint}</Text>
        <View style={styles.chips}>
          {ratees.map((r) => (
            <Pressable
              key={r.id}
              accessibilityLabel={tr.rate.mvpPick(r.name)}
              onPress={() => setMvp(r.id)}
              style={[styles.chip, mvp === r.id && styles.scoreOn]}>
              <Text style={mvp === r.id ? styles.scoreTextOn : undefined}>{r.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {submitted ? <Text style={styles.done}>{tr.rate.afterSubmit}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={() => (chosen.length || mvp) && onSubmit(chosen, mvp)}
        style={[styles.submit, !chosen.length && !mvp && styles.disabled]}>
        <Text style={styles.submitText}>{tr.rate.submit}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14 },
  intro: { fontSize: 15 },
  muted: { color: '#555' },
  ratee: { gap: 6 },
  name: { fontWeight: '600', fontSize: 16 },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  score: { width: 30, height: 34, borderRadius: 6, borderWidth: 1, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center' },
  scoreOn: { backgroundColor: '#1e8449', borderColor: '#1e8449' },
  scoreTextOn: { color: '#fff', fontWeight: '700' },
  done: { color: '#1e8449' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, borderWidth: 1, borderColor: '#ccc', paddingHorizontal: 12, paddingVertical: 6 },
  submit: { backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.5 },
});

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { FUN_CATEGORIES, POST, type FunVotes } from '@/domain/awards';
import { BadgePicker } from './Badges';
import { makeStyles, radius, useTheme } from '@/theme';

export type Ratee = { id: string; name: string };
export type RatingInput = { ratee_participant_id: string; score: number };

type Props = {
  ratees: Ratee[];
  onSubmit: (scores: RatingInput[], mvp: string | null, fun: FunVotes) => void;
  submitted?: boolean;
  saving?: boolean;
  initialMvp?: string | null;
  initialFun?: FunVotes;
};

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function RatingForm({ ratees, onSubmit, submitted, saving, initialMvp = null, initialFun = {} }: Props) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [mvp, setMvp] = useState<string | null>(initialMvp);
  const [fun, setFun] = useState<FunVotes>(initialFun);
  const anyFun = Object.keys(fun).length > 0;
  const chosen = ratees.filter((r) => scores[r.id] !== undefined).map((r) => ({ ratee_participant_id: r.id, score: scores[r.id] }));
  return (
    <View style={styles.container}>
      <Text style={styles.intro}>{tr.rate.intro}</Text>
      <Text style={styles.muted}>{tr.rate.skipHint}</Text>
      {ratees.map((r) => (
        <View key={r.id} style={[styles.ratee, styles.card]}>
          <Text style={styles.name}>{r.name}</Text>
          <View style={styles.scale}>
            {SCORES.map((n) => (
              <Pressable
                key={n}
                accessibilityLabel={`${r.name}: ${n}`}
                onPress={() => setScores((s) => ({ ...s, [r.id]: n }))}
                style={[styles.score, scores[r.id] === n && styles.scoreOn]}>
                <Text style={scores[r.id] === n ? styles.scoreTextOn : styles.scoreText}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <View style={[styles.ratee, styles.card, styles.mvpCard]}>
        <Text style={[styles.name, { color: night.gold }]}>{tr.rate.mvpTitle}</Text>
        <Text style={styles.muted}>{tr.rate.mvpHint}</Text>
        <View style={styles.chips}>
          {ratees.map((r) => (
            <Pressable
              key={r.id}
              accessibilityLabel={tr.rate.mvpPick(r.name)}
              onPress={() => setMvp(r.id)}
              style={[styles.chip, mvp === r.id && styles.mvpOn]}>
              <Text style={mvp === r.id ? styles.mvpTextOn : styles.scoreText}>{r.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={[styles.ratee, styles.card]}>
        <Text style={styles.name}>{tr.rate.funTitle}</Text>
        <Text style={styles.muted}>{tr.rate.funHint}</Text>
        {FUN_CATEGORIES.map((cat) => (
          <View key={cat} style={{ gap: 6 }}>
            <Text style={styles.cat}>{tr.awards.cat[cat]}</Text>
            <Text style={styles.muted}>{tr.awards.hint[cat]}</Text>
            <View style={styles.chips}>
              {(cat === 'kurtarici' ? [...ratees, { id: POST, name: tr.awards.post }] : ratees).map((r) => {
                const on = fun[cat] === r.id;
                return (
                  <Pressable
                    key={r.id}
                    accessibilityLabel={tr.rate.funPick(tr.awards.cat[cat], r.name)}
                    accessibilityState={{ selected: on }}
                    onPress={() =>
                      setFun((f) => {
                        const { [cat]: _, ...rest } = f;
                        return on ? rest : { ...rest, [cat]: r.id };
                      })
                    }
                    style={[styles.chip, on && styles.funOn]}>
                    <Text style={on ? styles.mvpTextOn : styles.scoreText}>{r.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>
      <BadgePicker ratees={ratees} votes={fun} onChange={setFun} />
      {submitted ? <Text style={styles.done}>{tr.rate.afterSubmit}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={() => (chosen.length || mvp || anyFun) && onSubmit(chosen, mvp, fun)}
        style={[styles.submit, primaryGlow, !chosen.length && !mvp && !anyFun && styles.disabled]}>
        <Text style={styles.submitText}>{tr.rate.submit}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { padding: 20, gap: 14 },
  intro: { fontSize: 15, color: night.text },
  muted: { color: night.textMuted, fontSize: 13 },
  card: { ...glass, borderRadius: radius.row, padding: 16 },
  mvpCard: { borderColor: 'rgba(244,211,94,0.25)' },
  ratee: { gap: 10 },
  name: { fontWeight: '600', fontSize: 16, color: night.text },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  score: { width: 30, height: 40, borderRadius: 10, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  scoreOn: { backgroundColor: night.greenSolid },
  scoreText: { color: night.textSecondary, fontWeight: '600' },
  scoreTextOn: { color: '#fff', fontWeight: '700' },
  done: { color: night.green },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, backgroundColor: night.fill, paddingHorizontal: 14, paddingVertical: 8 },
  mvpOn: { backgroundColor: night.gold },
  funOn: { backgroundColor: night.green },
  cat: { color: night.textSecondary, fontWeight: '700', fontSize: 14, marginTop: 4 },
  mvpTextOn: { color: night.bg, fontWeight: '700' },
  submit: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontWeight: '600', fontSize: 17 },
  disabled: { opacity: 0.5 },
}));

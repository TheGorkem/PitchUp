import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MAX_TEAMS, MIN_TEAMS, type Format } from '@/domain/tournament';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { PillSwitch, PrimaryButton } from './Night';
import { TeamSplitter } from './Tournament';

export type TournamentInput = { name: string; format: Format; teams: { name: string; members: string[] }[] };

export function TournamentForm({ players, onSubmit, busy }: {
  players: { id: string; name: string }[];
  onSubmit: (v: TournamentInput) => void;
  busy?: boolean;
}) {
  const { night, mode } = useTheme();
  const styles = useStyles();
  const [name, setName] = useState('');
  const [format, setFormat] = useState<Format>('league');
  const [count, setCount] = useState(4);
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const [assign, setAssign] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const labels = Array.from({ length: count }, (_, i) => teamNames[i]?.trim() || tr.tournament.teamName(i));

  const resize = (n: number) => {
    const c = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, n));
    setCount(c);
    setAssign((a) => Object.fromEntries(Object.entries(a).filter(([, t]) => t < c)));
  };
  const shuffle = () => {
    const ids = players.map((p) => p.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setAssign(Object.fromEntries(ids.map((id, i) => [id, i % count])));
  };
  const submit = () => {
    if (!name.trim()) return setError(tr.tournament.nameRequired);
    setError(null);
    onSubmit({
      name: name.trim(),
      format,
      teams: labels.map((label, i) => ({ name: label, members: players.filter((p) => assign[p.id] === i).map((p) => p.id) })),
    });
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={styles.label}>{tr.tournament.name}</Text>
        <TextInput accessibilityLabel={tr.tournament.name} placeholder={tr.tournament.namePlaceholder} placeholderTextColor={night.textFaint}
          keyboardAppearance={mode} value={name} onChangeText={setName} maxLength={40} style={styles.input} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <View style={{ gap: 6 }}>
        <PillSwitch<Format> height={40} strong={false} value={format} onChange={setFormat}
          options={(['league', 'knockout'] as Format[]).map((f) => ({ value: f, label: tr.tournament.format[f] }))} />
        <Text style={styles.hint}>{tr.tournament.formatHint[format]}</Text>
      </View>
      <View style={styles.countRow}>
        <Text style={[styles.label, { flex: 1 }]}>{tr.tournament.teamCount}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.tournament.fewerTeams} onPress={() => resize(count - 1)} style={styles.step}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Text style={styles.count}>{count}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr.tournament.moreTeams} onPress={() => resize(count + 1)} style={styles.step}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        {labels.map((_, i) => (
          <TextInput key={i} accessibilityLabel={tr.tournament.teamName(i)} placeholder={tr.tournament.teamName(i)} placeholderTextColor={night.textFaint}
            keyboardAppearance={mode} value={teamNames[i] ?? ''} maxLength={30} style={styles.input}
            onChangeText={(v) => setTeamNames((t) => { const n = [...t]; n[i] = v; return n; })} />
        ))}
      </View>
      {players.length ? (
        <View style={{ gap: 8 }}>
          <View style={styles.countRow}>
            <Text style={[styles.label, { flex: 1 }]}>{tr.tournament.players}</Text>
            <Pressable accessibilityRole="button" onPress={shuffle} hitSlop={8}>
              <Text style={styles.link}>{tr.tournament.shuffle}</Text>
            </Pressable>
          </View>
          <Text style={styles.hint}>{tr.tournament.playersHint}</Text>
          <TeamSplitter teamNames={labels} players={players} assign={assign} onChange={setAssign} />
        </View>
      ) : null}
      <PrimaryButton label={tr.tournament.create} onPress={submit} disabled={busy} />
    </View>
  );
}

const useStyles = makeStyles((night, glass) => ({
  label: { fontWeight: '600', color: night.textMuted, fontSize: 13 },
  hint: { color: night.textFaint, fontSize: 13 },
  input: { ...glass, borderRadius: radius.control, padding: 14, color: night.text, fontSize: 16 },
  error: { color: night.danger },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: night.text, fontSize: 18, fontWeight: '700' },
  count: { color: night.text, fontSize: 18, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  link: { color: night.green, fontWeight: '600', fontSize: 14 },
}));

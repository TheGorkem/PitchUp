import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { VERDICTS, type CourtCase, type Verdict } from '@/api/court';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard, PrimaryButton, ProgressBar } from './Night';

const DEFENSE_SECONDS = 30;

/** Suç duyurusu: sanığı ve suçu seç, davayı aç. */
export function AccuseForm({ players, busy, onSubmit }: { players: { id: string; name: string }[]; busy?: boolean; onSubmit: (accused: string, charge: string) => void }) {
  const { night } = useTheme();
  const styles = useStyles();
  const [accused, setAccused] = useState<string | null>(null);
  const [charge, setCharge] = useState('');
  const text = charge.trim();
  const ready = !!accused && text.length >= 3 && !busy;
  if (!players.length) return <Text style={styles.muted}>{tr.court.noDefendants}</Text>;
  return (
    <GlassCard style={{ gap: 12 }}>
      <Text style={styles.label}>{tr.court.who}</Text>
      <View style={styles.chips}>
        {players.map((p) => (
          <Pressable key={p.id} accessibilityRole="radio" accessibilityLabel={tr.court.accuse(p.name)} accessibilityState={{ selected: accused === p.id }}
            onPress={() => setAccused(p.id)} style={[styles.chip, accused === p.id && styles.chipOn]}>
            <Text style={[styles.chipText, accused === p.id && styles.chipTextOn]}>{p.name}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{tr.court.what}</Text>
      <View style={styles.chips}>
        {tr.court.charges.map((c) => (
          <Pressable key={c} accessibilityRole="radio" accessibilityState={{ selected: charge === c }} onPress={() => setCharge(c)}
            style={[styles.chip, charge === c && styles.chipOn]}>
            <Text style={[styles.chipText, charge === c && styles.chipTextOn]}>{c}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput accessibilityLabel={tr.court.chargePlaceholder} placeholder={tr.court.chargePlaceholder} placeholderTextColor={night.textFaint}
        value={charge} onChangeText={setCharge} maxLength={140} style={styles.input} />
      <PrimaryButton label={tr.court.send} disabled={!ready} onPress={() => ready && onSubmit(accused!, text)} />
    </GlassCard>
  );
}

/** 30 saniyelik savunma: geri sayım biter bitmez yazı alanı kapanır. */
export function DefenseTimer({ left, busy, onSend }: { left: number; busy?: boolean; onSend: (text: string) => void }) {
  const { night } = useTheme();
  const styles = useStyles();
  const [endsAt] = useState(() => Date.now() + left * 1000);
  const [sec, setSec] = useState(left);
  const [text, setText] = useState('');
  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSec(s);
      if (s === 0) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
  }, [endsAt]);
  if (sec <= 0) return <Text style={styles.muted}>{tr.court.timeUp}</Text>;
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="timer" style={[styles.clock, { color: sec <= 10 ? night.danger : night.text }]}>{tr.court.seconds(sec)}</Text>
      <ProgressBar value={sec / DEFENSE_SECONDS} color={sec <= 10 ? night.danger : undefined} />
      <TextInput autoFocus accessibilityLabel={tr.court.defensePlaceholder} placeholder={tr.court.defensePlaceholder} placeholderTextColor={night.textFaint}
        value={text} onChangeText={setText} maxLength={140} style={styles.input} />
      <View style={styles.chips}>
        {tr.excuses.presets.slice(0, 6).map((p) => (
          <Pressable key={p} accessibilityRole="button" onPress={() => setText(p)} style={styles.chip}>
            <Text style={styles.chipText}>{p}</Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton label={tr.court.sendDefense} disabled={busy || !text.trim()} onPress={() => text.trim() && onSend(text.trim())} />
    </View>
  );
}

type CaseProps = {
  c: CourtCase;
  nameOf: (participantId: string) => string;
  busy?: boolean;
  onStart: () => void;
  onDefend: (text: string) => void;
  onVote: (v: Verdict) => void;
  onDelete: () => void;
};

/** Tek dava: suçlama, savunma, jüri oyu ya da karar. */
export function CaseCard({ c, nameOf, busy, onStart, onDefend, onVote, onDelete }: CaseProps) {
  const { night } = useTheme();
  const styles = useStyles();
  const COLOR: Record<Verdict, string> = { suclu: night.danger, beraat: night.green, acidim: night.gold };
  const isAccused = c.role === 'accused';
  const hours = Math.ceil((Date.parse(c.closes_at) - Date.now()) / 3600_000);

  const defense = () => {
    if (c.defense) return <Text style={styles.body}>{`“${c.defense}”`}</Text>;
    if (isAccused && c.open && c.defense_state === 'waiting') {
      return (
        <View style={{ gap: 10 }}>
          <Text style={styles.muted}>{tr.court.startHint}</Text>
          <PrimaryButton label={tr.court.start} disabled={busy} onPress={onStart} />
        </View>
      );
    }
    if (isAccused && c.defense_state === 'running') return <DefenseTimer left={c.defense_left ?? 0} busy={busy} onSend={onDefend} />;
    const text = { waiting: tr.court.defenseWaiting, running: tr.court.defenseRunning, missed: tr.court.defenseMissed, given: '' }[c.defense_state];
    return <Text style={styles.muted}>{text}</Text>;
  };

  return (
    <GlassCard style={{ gap: 14 }}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.accused}>{nameOf(c.accused)}</Text>
          <Text style={styles.charge}>{c.charge}</Text>
          <Text style={styles.muted}>{tr.court.vs(nameOf(c.accuser))}</Text>
        </View>
        {c.verdict ? (
          <View testID="verdict" style={[styles.stamp, { borderColor: COLOR[c.verdict] }]}>
            <Text style={[styles.stampText, { color: COLOR[c.verdict] }]}>{c.votes ? tr.court.verdict[c.verdict] : tr.court.noJury}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.defense}>
        <Text style={styles.label}>{tr.court.defense}</Text>
        {defense()}
      </View>

      {c.open ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>{tr.court.jury}</Text>
          {c.role === 'jury' ? (
            <>
              <View style={styles.verdicts}>
                {VERDICTS.map((v) => {
                  const on = c.mine === v;
                  return (
                    <Pressable key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} disabled={busy} onPress={() => onVote(v)}
                      style={[styles.verdict, { borderColor: COLOR[v] }, on && { backgroundColor: COLOR[v] }]}>
                      <Text style={[styles.verdictText, { color: on ? night.bg : COLOR[v] }]}>{tr.court.verdict[v]}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.muted}>{tr.court.juryHint}</Text>
            </>
          ) : (
            <Text style={styles.muted}>{tr.court.partyHint}</Text>
          )}
          <Text style={styles.muted}>{`${tr.court.votes(c.votes)} · ${tr.court.left(hours)}`}</Text>
        </View>
      ) : c.tally && c.votes ? (
        <Text style={styles.muted}>{VERDICTS.map((v) => `${tr.court.verdict[v]}: ${c.tally![v]}`).join(' · ')}</Text>
      ) : null}

      {c.can_delete ? (
        <Pressable accessibilityRole="button" hitSlop={8} disabled={busy} onPress={onDelete}>
          <Text style={styles.remove}>{tr.court.remove}</Text>
        </Pressable>
      ) : null}
    </GlassCard>
  );
}

const useStyles = makeStyles((night, glass) => ({
  label: { color: night.textSecondary, fontSize: 14, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 13, lineHeight: 18 },
  body: { color: night.text, fontSize: 16, fontWeight: '600', fontStyle: 'italic' },
  head: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  accused: { color: night.text, fontSize: 22, fontWeight: '800' },
  charge: { color: night.orange, fontSize: 16, fontWeight: '700' },
  stamp: { borderWidth: 2.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, maxWidth: 130, transform: [{ rotate: '7deg' }] },
  stampText: { fontSize: 16, fontWeight: '900', textAlign: 'center' },
  defense: { backgroundColor: night.fill, borderRadius: radius.control, padding: 14, gap: 8 },
  clock: { fontSize: 34, fontWeight: '900', fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: radius.pill, backgroundColor: night.fill, paddingHorizontal: 14, paddingVertical: 10 },
  chipOn: { backgroundColor: night.orange },
  chipText: { color: night.textSecondary, fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: night.bg, fontWeight: '700' },
  input: { ...glass, borderRadius: radius.control, paddingHorizontal: 14, height: 48, color: night.text, fontSize: 15 },
  verdicts: { flexDirection: 'row', gap: 8 },
  verdict: { flex: 1, minHeight: 48, borderWidth: 1.5, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  verdictText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  remove: { color: night.danger, fontSize: 14, fontWeight: '600' },
}));

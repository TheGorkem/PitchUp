import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ATTRS, type Attr, type CardValues } from '@/domain/cards';
import type { Position } from '@/domain/types';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';
import { GlassCard, PillSwitch, PrimaryButton } from './Night';

export type CardInput = { position: Position } & CardValues;

const clamp = (n: number) => Math.max(1, Math.min(99, n));
const POSITIONS: Position[] = ['gk', 'def', 'mid', 'fwd'];

/** Oyuncunun kendi kartını girdiği form. Dokunuş 1, basılı tutma 5 değiştirir. */
export function CardEditor({ initial, onSave, busy }: { initial: CardInput; onSave: (c: CardInput) => void; busy?: boolean }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const [card, setCard] = useState<CardInput>(initial);
  const bump = (a: Attr, d: number) => setCard((c) => ({ ...c, [a]: clamp(c[a] + d) }));
  return (
    <View style={{ gap: 14 }}>
      <PillSwitch<Position>
        value={card.position}
        onChange={(position) => setCard((c) => ({ ...c, position }))}
        options={POSITIONS.map((p) => ({ value: p, label: tr.profile.positions[p] }))}
      />
      <GlassCard style={{ padding: 6 }}>
        {ATTRS.map((a, i) => (
          <View key={a} style={[styles.row, i > 0 && styles.divider]}>
            <Text style={styles.label}>{tr.cards.attrs[a]}</Text>
            <Step label={`${tr.cards.attrs[a]} −`} text="−" onPress={() => bump(a, -1)} onLong={() => bump(a, -5)} />
            <Text style={styles.value}>{card[a]}</Text>
            <Step label={`${tr.cards.attrs[a]} +`} text="+" onPress={() => bump(a, 1)} onLong={() => bump(a, 5)} />
          </View>
        ))}
      </GlassCard>
      <PrimaryButton label={tr.common.save} disabled={busy} onPress={() => onSave(card)} />
    </View>
  );
}

function Step({ label, text, onPress, onLong }: { label: string; text: string; onPress: () => void; onLong: () => void }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onLongPress={onLong} hitSlop={6} style={styles.step}>
      <Text style={styles.stepText}>{text}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: night.fill },
  label: { flex: 1, color: night.text, fontSize: 16, fontWeight: '600' },
  value: { color: night.text, fontSize: 20, fontWeight: '800', width: 36, textAlign: 'center', fontVariant: ['tabular-nums'] },
  step: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: night.glassStrong, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: night.text, fontSize: 22, fontWeight: '600' },
}));

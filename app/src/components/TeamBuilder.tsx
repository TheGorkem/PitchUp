import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { balanceTeams, randomTeams, type Pair, type Teams } from '@/domain/balance';
import { defaultFormation, formationsFor, slotsFor, type FormationKey } from '@/domain/formations';
import type { Position, TeamSide } from '@/domain/types';
import { Pitch } from './Pitch';
import { glass, night, nightText, primaryGlow, radius } from '@/theme';
import { defaultCard, type CardValues } from '@/domain/cards';
import { previewMatch } from '@/domain/simulate';

export type BuilderPlayer = {
  id: string;
  name: string;
  rating: number | null;
  position: Position | null;
  team: TeamSide | null;
  slot: string | null;
  /** Oyuncu kartının etkin değerleri; kartı yoksa 60 sayılır. */
  card?: CardValues | null;
};
export type Assignment = { participant_id: string; team: TeamSide; slot: string | null };

type Props = {
  players: BuilderPlayer[];
  playersPerTeam: number;
  groupMean: number;
  editable: boolean;
  initialFormations?: { A: FormationKey | null; B: FormationKey | null };
  onSave: (assignments: Assignment[], formationA: FormationKey, formationB: FormationKey) => void;
  saving?: boolean;
};

type Place = { team: TeamSide | null; slot: string | null };
export const TEAM_COLORS: Record<TeamSide, string> = { A: '#5BE3A6', B: '#F5A25D' };

/** Takım üyelerini dizilişin yerlerine mevki tercihine göre yerleştirir. */
export function autoPlace(members: { id: string; position: Position | null }[], formation: FormationKey): Record<string, string | null> {
  const free = slotsFor(formation);
  const out: Record<string, string | null> = {};
  const take = (pred: (pos: Position) => boolean) => {
    const i = free.findIndex((s) => pred(s.position));
    return i >= 0 ? free.splice(i, 1)[0].id : null;
  };
  const pending: typeof members = [];
  for (const m of members) {
    const s = m.position ? take((pos) => pos === m.position) : null;
    if (s) out[m.id] = s;
    else pending.push(m);
  }
  for (const m of pending) out[m.id] = take((pos) => pos !== 'gk') ?? take(() => true);
  return out;
}

export function TeamBuilder({ players, playersPerTeam, groupMean, editable, initialFormations, onSave, saving }: Props) {
  const options = formationsFor(playersPerTeam);
  const [formation, setFormation] = useState<Record<TeamSide, FormationKey>>({
    A: initialFormations?.A ?? defaultFormation(playersPerTeam),
    B: initialFormations?.B ?? defaultFormation(playersPerTeam),
  });
  const [places, setPlaces] = useState<Record<string, Place>>(
    Object.fromEntries(players.map((p) => [p.id, { team: p.team, slot: p.slot }])),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [pairing, setPairing] = useState<string | null | false>(false); // false: kapalı, null: ilk oyuncu bekleniyor
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const applyTeams = (t: Teams) => {
    const next: Record<string, Place> = Object.fromEntries(players.map((p) => [p.id, { team: null, slot: null }]));
    for (const side of ['A', 'B'] as const) {
      const slots = autoPlace(t[side].map((id) => byId.get(id)!), formation[side]);
      for (const id of t[side]) next[id] = { team: side, slot: slots[id] };
    }
    setPlaces(next);
    setSelected(null);
  };

  const placeSelected = (team: TeamSide | null, slot: string | null) => {
    if (!selected) return;
    setPlaces((prev) => {
      const next = { ...prev };
      if (team && slot) {
        for (const [id, pl] of Object.entries(next)) if (pl.team === team && pl.slot === slot) next[id] = { team, slot: null };
      }
      next[selected] = { team, slot };
      return next;
    });
    setSelected(null);
  };

  const changeFormation = (side: TeamSide, f: FormationKey) => {
    setFormation((prev) => ({ ...prev, [side]: f }));
    const members = players.filter((p) => places[p.id]?.team === side);
    const slots = autoPlace(members, f);
    setPlaces((prev) => ({ ...prev, ...Object.fromEntries(members.map((m) => [m.id, { team: side, slot: slots[m.id] }])) }));
  };

  const chip = (p: BuilderPlayer) => (
    <Pressable
      key={p.id}
      disabled={!editable}
      onPress={() => {
        if (pairing === false) return setSelected(selected === p.id ? null : p.id);
        if (pairing === null) return setPairing(p.id);
        if (pairing !== p.id) setPairs((prev) => [...prev, [pairing, p.id]]);
        setPairing(false);
      }}
      style={[styles.chip, (selected === p.id || pairing === p.id) && styles.chipOn]}>
      <Text testID="player-name" style={nightText}>{p.name}</Text>
    </Pressable>
  );

  const team = (side: TeamSide) => {
    const members = players.filter((p) => places[p.id]?.team === side);
    return (
      <View key={side} style={styles.team}>
        <View style={styles.teamHeader}>
          <Text style={[styles.teamName, { color: TEAM_COLORS[side] }]}>
            {tr.teams.teamName[side]} · {members.length}
          </Text>
          {editable && selected ? (
            <Pressable accessibilityLabel={tr.teams.moveTo(side)} onPress={() => placeSelected(side, null)} style={styles.small}>
              <Text style={nightText}>+</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.row}>
          {options.map((f) => (
            <Pressable key={f} disabled={!editable} onPress={() => changeFormation(side, f)} style={[styles.formation, formation[side] === f && styles.chipOn]}>
              <Text style={nightText}>{f}</Text>
            </Pressable>
          ))}
        </View>
        <Pitch
          formation={formation[side]}
          color={TEAM_COLORS[side]}
          players={members.map((m) => ({ id: m.id, name: m.name, slot: places[m.id].slot }))}
          onSlotPress={editable && selected ? (slot) => placeSelected(side, slot) : undefined}
        />
        <View style={styles.row} testID={`team-${side}`}>
          {members.map(chip)}
        </View>
      </View>
    );
  };

  const unassigned = players.filter((p) => !places[p.id]?.team);

  // Takımlar değiştikçe kartlardan kazanma ihtimali (300 tekrar, sabit tohum: aynı dizilişte aynı sonuç).
  const placeKey = players.map((p) => `${p.id}:${places[p.id]?.team}:${places[p.id]?.slot}`).join(',');
  const odds = useMemo(() => {
    const side = (t: TeamSide) =>
      players.filter((p) => places[p.id]?.team === t).map((p) => ({
        id: p.id, name: p.name, values: p.card ?? defaultCard(),
        isGk: places[p.id]?.slot ? places[p.id].slot === 'gk' : p.position === 'gk',
      }));
    const a = side('A');
    const b = side('B');
    return a.length && b.length ? previewMatch(a, b, 60, 300, 42) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey]);

  const save = () => {
    const assignments: Assignment[] = players
      .filter((p) => places[p.id]?.team)
      .map((p) => ({ participant_id: p.id, team: places[p.id].team!, slot: places[p.id].slot }));
    onSave(assignments, formation.A, formation.B);
  };

  return (
    <View style={styles.container}>
      {odds ? (
        <View style={{ gap: 6 }}>
          <View style={styles.oddsBar}>
            <View style={{ flex: odds.pA, backgroundColor: TEAM_COLORS.A }} />
            <View style={{ flex: odds.pDraw, backgroundColor: 'rgba(255,255,255,0.25)' }} />
            <View style={{ flex: odds.pB, backgroundColor: TEAM_COLORS.B }} />
          </View>
          <Text testID="odds" style={styles.hint}>{tr.teams.odds(odds.pA, odds.pDraw, odds.pB)}</Text>
        </View>
      ) : null}
      {editable ? (
        <>
          <Text style={styles.hint}>{tr.teams.hint}</Text>
          <View style={styles.row}>
            <Pressable style={styles.action} onPress={() => applyTeams(balanceTeams(players, groupMean, pairs))}>
              <Text style={nightText}>{tr.teams.balance}</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => applyTeams(randomTeams(players, Math.random, pairs))}>
              <Text style={nightText}>{tr.teams.shuffle}</Text>
            </Pressable>
            <Pressable
              style={[styles.action, pairing !== false && styles.chipOn]}
              onPress={() => {
                setSelected(null);
                setPairing(pairing === false ? null : false);
              }}>
              <Text style={nightText}>{tr.teams.keepTogether}</Text>
            </Pressable>
          </View>
          {pairing !== false ? <Text style={styles.hint}>{tr.teams.keepTogetherHint}</Text> : null}
          {pairs.length ? (
            <View style={styles.row}>
              {pairs.map(([a, b], i) => (
                <Pressable
                  key={`${a}-${b}`}
                  accessibilityLabel={tr.teams.removePair(byId.get(a)!.name, byId.get(b)!.name)}
                  onPress={() => setPairs((prev) => prev.filter((_, j) => j !== i))}
                  style={[styles.formation, styles.pair]}>
                  <Text style={nightText}>{tr.teams.pairLabel(byId.get(a)!.name, byId.get(b)!.name)}</Text>
                  <Text style={nightText}>✕</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      {unassigned.length ? (
        <View>
          <View style={styles.teamHeader}>
            <Text style={styles.teamName}>{tr.match.unassigned}</Text>
            {editable && selected ? (
              <Pressable accessibilityLabel={tr.teams.unassign} onPress={() => placeSelected(null, null)} style={styles.small}>
                <Text style={nightText}>−</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.row} testID="unassigned">
            {unassigned.map(chip)}
          </View>
        </View>
      ) : null}
      {team('A')}
      {team('B')}
      {editable ? (
        <Pressable accessibilityRole="button" disabled={saving} onPress={save} style={styles.save}>
          <Text style={styles.saveText}>{tr.common.save}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  oddsBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)' },
  container: { gap: 16, padding: 20 },
  hint: { color: night.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flex: 1, ...glass, borderRadius: radius.pill, height: 46, alignItems: 'center', justifyContent: 'center' },
  team: { gap: 10, ...glass, borderRadius: radius.card, padding: 14 },
  teamHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  teamName: { fontSize: 17, fontWeight: '700', color: night.text },
  small: { ...glass, borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  formation: { ...glass, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  pair: { flexDirection: 'row', gap: 6 },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  save: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center', ...primaryGlow },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 17 },
});

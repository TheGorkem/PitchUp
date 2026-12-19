import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { balanceTeams, randomTeams, type Pair, type Teams } from '@/domain/balance';
import { defaultFormation, formationsFor, slotsFor, type FormationKey } from '@/domain/formations';
import type { Position, TeamSide } from '@/domain/types';
import { Pitch } from './Pitch';

export type BuilderPlayer = {
  id: string;
  name: string;
  rating: number | null;
  position: Position | null;
  team: TeamSide | null;
  slot: string | null;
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
export const TEAM_COLORS: Record<TeamSide, string> = { A: '#1e8449', B: '#e67e22' };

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
      <Text testID="player-name">{p.name}</Text>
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
              <Text>+</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.row}>
          {options.map((f) => (
            <Pressable key={f} disabled={!editable} onPress={() => changeFormation(side, f)} style={[styles.formation, formation[side] === f && styles.chipOn]}>
              <Text>{f}</Text>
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

  const save = () => {
    const assignments: Assignment[] = players
      .filter((p) => places[p.id]?.team)
      .map((p) => ({ participant_id: p.id, team: places[p.id].team!, slot: places[p.id].slot }));
    onSave(assignments, formation.A, formation.B);
  };

  return (
    <View style={styles.container}>
      {editable ? (
        <>
          <Text style={styles.hint}>{tr.teams.hint}</Text>
          <View style={styles.row}>
            <Pressable style={styles.action} onPress={() => applyTeams(balanceTeams(players, groupMean, pairs))}>
              <Text>{tr.teams.balance}</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => applyTeams(randomTeams(players, Math.random, pairs))}>
              <Text>{tr.teams.shuffle}</Text>
            </Pressable>
            <Pressable
              style={[styles.action, pairing !== false && styles.chipOn]}
              onPress={() => {
                setSelected(null);
                setPairing(pairing === false ? null : false);
              }}>
              <Text>{tr.teams.keepTogether}</Text>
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
                  <Text>{tr.teams.pairLabel(byId.get(a)!.name, byId.get(b)!.name)}</Text>
                  <Text>✕</Text>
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
                <Text>−</Text>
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
  container: { gap: 16, padding: 16 },
  hint: { color: '#555' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, alignItems: 'center' },
  team: { gap: 8 },
  teamHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  teamName: { fontSize: 17, fontWeight: '700' },
  small: { borderWidth: 1, borderColor: '#ccc', borderRadius: 14, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  formation: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  pair: { flexDirection: 'row', gap: 6 },
  chipOn: { backgroundColor: '#d5f5e3', borderColor: '#1e8449' },
  save: { backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '600' },
});

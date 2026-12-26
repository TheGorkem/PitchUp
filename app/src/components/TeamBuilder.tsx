import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, type NativeGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { tr } from '@/i18n/tr';
import { balanceTeams, randomTeams, type Pair, type Teams } from '@/domain/balance';
import {
  applyDrop, CUSTOM, defaultFormation, formationsFor, pitchPlace, resolveDrop, slotsFor, toCustom,
  type DropZones, type FormationKey, type Place, type Rect,
} from '@/domain/formations';
import type { Position, TeamSide } from '@/domain/types';
import { Pitch } from './Pitch';
import { makeStyles, radius, useTheme } from '@/theme';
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
  /** Uygulamada hesabı var mı (misafir değil); yalnızca bunlar kaptan olabilir. */
  hasAccount?: boolean;
};
export type Captains = Record<TeamSide, string | null>;
export type SlotAssignment = { participant_id: string; slot: string | null };
export type Assignment = { participant_id: string; team: TeamSide; slot: string | null };

type Props = {
  players: BuilderPlayer[];
  playersPerTeam: number;
  groupMean: number;
  editable: boolean;
  initialFormations?: { A: FormationKey | null; B: FormationKey | null };
  onSave: (assignments: Assignment[], formationA: FormationKey, formationB: FormationKey, captains: Captains) => void;
  saving?: boolean;
  /** Seçili kaptanlar (katılımcı id). */
  captains?: Captains;
  /** Kullanıcı bu takımın kaptanıysa ve yönetici değilse: yalnızca kendi takımını dizer. */
  captainOf?: TeamSide | null;
  onSaveMyTeam?: (formation: FormationKey, slots: SlotAssignment[]) => void;
  /** İçinde durduğu kaydırma alanı: sürükleme onu bekletir, kenara gelince kaydırır. */
  scroll?: BuilderScroll;
};

export type BuilderScroll = { gesture: NativeGesture; by: (dy: number) => void };
/** Kendiliğinden kaydırmanın başladığı kenar payı. */
const EDGE = 110;

export const TEAM_COLORS: Record<TeamSide, string> = { A: '#5BE3A6', B: '#F5A25D' };

/** Takım üyelerini dizilişin yerlerine mevki tercihine göre yerleştirir. */
export function autoPlace(members: { id: string; position: Position | null }[], formation: FormationKey): Record<string, string | null> {
  // Serbest dizilişte önce takım boyuna uygun hazır dizilişe yerleştir, sonra o noktaları serbest yer yap.
  if (formation === CUSTOM) {
    const base = defaultFormation(Math.max(members.length, 2));
    return toCustom(base, autoPlace(members, base));
  }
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

type ViewRef = ComponentRef<typeof View>;
type DragHandlers = {
  onStart: (id: string, x: number, y: number) => void;
  onMove: (x: number, y: number) => void;
  onEnd: (x: number, y: number, canceled: boolean) => void;
};

/** Parmak biraz kayınca sürüklemeye başlar, sayfa kaymaz; kısa dokunuş içteki düğmeye gider. */
function Draggable({ id, enabled, handlers, scroll, children }: { id: string; enabled: boolean; handlers: DragHandlers; scroll?: BuilderScroll; children: ReactNode }) {
  const pan = usePanGesture({
    enabled,
    minDistance: 6,
    block: scroll?.gesture,
    runOnJS: true,
    onActivate: (e) => handlers.onStart(id, e.absoluteX, e.absoluteY),
    onUpdate: (e) => handlers.onMove(e.absoluteX, e.absoluteY),
    onDeactivate: (e) => handlers.onEnd(e.absoluteX, e.absoluteY, e.canceled),
  });
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false}>{children}</View>
    </GestureDetector>
  );
}

export function TeamBuilder({
  players, playersPerTeam, groupMean, editable, initialFormations, onSave, saving, captains: initialCaptains, captainOf, onSaveMyTeam, scroll,
}: Props) {
  const { night, glass, primaryGlow, nightText } = useTheme();
  const styles = useStyles();
  // Kaptan modu: yönetici değil ama bir takımın kaptanı; yalnızca o takımın dizilişi ve yerleri değişir.
  const captainMode = !editable && !!captainOf;
  const canEdit = (side: TeamSide | null) => editable || (captainMode && side === captainOf);
  const [captains, setCaptains] = useState<Captains>(initialCaptains ?? { A: null, B: null });
  const [captainPick, setCaptainPick] = useState<TeamSide | null>(null);
  const [captainError, setCaptainError] = useState(false);
  const options = [...formationsFor(playersPerTeam), CUSTOM];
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

  // Sürükle bırak: bırakma alanları sürükleme başlarken ölçülür, hayalet rozet parmağı izler.
  const [dragging, setDragging] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);
  const containerRef = useRef<ViewRef>(null);
  const pitchRefs = { A: useRef<ViewRef>(null), B: useRef<ViewRef>(null) };
  const teamRefs = { A: useRef<ViewRef>(null), B: useRef<ViewRef>(null) };
  const unassignedRef = useRef<ViewRef>(null);
  const origin = useRef({ x: 0, y: 0 });
  const gx = useSharedValue(0);
  const gy = useSharedValue(0);
  const ghostStyle = useAnimatedStyle(() => ({ transform: [{ translateX: gx.value - 40 }, { translateY: gy.value - 18 }] }));

  const finger = useRef({ x: 0, y: 0 });
  const startY = useRef(0);
  const scrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const windowHeight = useWindowDimensions().height;

  const measure = (ref: RefObject<ViewRef | null>, set: (r: Rect) => void) =>
    ref.current?.measureInWindow((x, y, width, height) => set({ x, y, width, height }));
  const moveGhost = () => {
    gx.value = finger.current.x - origin.current.x;
    gy.value = finger.current.y - origin.current.y;
  };
  const measureOrigin = () =>
    measure(containerRef, (r) => {
      origin.current = { x: r.x, y: r.y };
      moveGhost();
    });
  const stopScroll = () => {
    if (scrollTimer.current) clearInterval(scrollTimer.current);
    scrollTimer.current = null;
  };
  useEffect(() => stopScroll, []);
  // Parmak ekranın üst ya da alt kenarındayken sayfa kayar; öteki takımın sahasına da sürüklenebilir.
  const scrollAtEdge = () => {
    const { y } = finger.current;
    // Kenarda duran oyuncu ters yöne çekilirken sayfa kaymasın diye yalnızca kenara doğru gidişte.
    const dir = y < EDGE && y < startY.current - 20 ? -1 : y > windowHeight - EDGE && y > startY.current + 20 ? 1 : 0;
    if (!dir || !scroll) return stopScroll();
    if (scrollTimer.current) return;
    scrollTimer.current = setInterval(() => {
      scroll.by(finger.current.y < EDGE ? -10 : 10);
      measureOrigin();
    }, 16);
  };
  const drag: DragHandlers = {
    onStart: (id, x, y) => {
      setSelected(null);
      dragId.current = id;
      setDragging(id);
      finger.current = { x, y };
      startY.current = y;
      measureOrigin();
    },
    onMove: (x, y) => {
      finger.current = { x, y };
      moveGhost();
      scrollAtEdge();
    },
    onEnd: (x, y, canceled) => {
      stopScroll();
      const id = dragId.current;
      dragId.current = null;
      setDragging(null);
      if (!id || canceled) return;
      // Alanlar bırakma anında ölçülür: sürüklerken sayfa kaymış olabilir.
      const zones: DropZones = { pitch: {}, team: {} };
      for (const t of ['A', 'B'] as const) {
        measure(pitchRefs[t], (r) => (zones.pitch[t] = r));
        measure(teamRefs[t], (r) => (zones.team[t] = r));
      }
      measure(unassignedRef, (r) => (zones.unassigned = r));
      setTimeout(() => {
        const target = resolveDrop(zones, formation, x, y);
        if (!target) return;
        if (captainMode && (target.team !== captainOf || !target.slot)) return;
        setPlaces((prev) => applyDrop(prev, id, target));
      }, 0);
    },
  };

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
    setPlaces((prev) => applyDrop(prev, selected, { team, slot }));
    setSelected(null);
  };

  const changeFormation = (side: TeamSide, f: FormationKey) => {
    setFormation((prev) => ({ ...prev, [side]: f }));
    const members = players.filter((p) => places[p.id]?.team === side);
    // Serbeste geçerken herkes durduğu yerde kalır; diğer geçişlerde dizilişe yeniden yerleşir.
    const slots =
      f === CUSTOM && formation[side] !== CUSTOM
        ? toCustom(formation[side], Object.fromEntries(members.map((m) => [m.id, places[m.id].slot])))
        : autoPlace(members, f);
    setPlaces((prev) => ({ ...prev, ...Object.fromEntries(members.map((m) => [m.id, { team: side, slot: slots[m.id] }])) }));
  };

  const isCaptain = (id: string) => captains.A === id || captains.B === id;
  const pickCaptain = (p: BuilderPlayer) => {
    const side = captainPick!;
    if (p.hasAccount === false) return setCaptainError(true);
    setCaptainError(false);
    setCaptains((prev) => ({ A: prev.A === p.id ? null : prev.A, B: prev.B === p.id ? null : prev.B, [side]: p.id }));
    // Kaptan kendi takımında oynar.
    if (places[p.id]?.team !== side) setPlaces((prev) => applyDrop(prev, p.id, { team: side, slot: null }));
    setCaptainPick(null);
  };

  const pressPlayer = (p: BuilderPlayer) => {
    if (captainPick) return pickCaptain(p);
    if (pairing === false) return setSelected(selected === p.id ? null : p.id);
    if (pairing === null) return setPairing(p.id);
    if (pairing !== p.id) setPairs((prev) => [...prev, [pairing, p.id]]);
    setPairing(false);
  };

  /** Sahadaki yere dokunma: seçili oyuncu oraya gider (doluysa yer değiştirirler), seçili yoksa oradaki oyuncu seçilir. */
  const pressSlot = (side: TeamSide, slot: string) => {
    const there = players.find((p) => places[p.id]?.team === side && places[p.id].slot === slot);
    const canMove = selected && selected !== there?.id && (!captainMode || places[selected]?.team === side);
    if (canMove && !captainPick && pairing === false) return placeSelected(side, slot);
    if (there) pressPlayer(there);
  };

  const chip = (p: BuilderPlayer) => (
    <Draggable key={p.id} id={p.id} enabled={canEdit(places[p.id]?.team ?? null) && pairing === false && !captainPick} handlers={drag} scroll={scroll}>
    <Pressable
      disabled={!canEdit(places[p.id]?.team ?? null)}
      accessibilityLabel={isCaptain(p.id) ? tr.captain.badge(p.name) : undefined}
      onPress={() => pressPlayer(p)}
      style={[styles.chip, (selected === p.id || pairing === p.id) && styles.chipOn, dragging === p.id && { opacity: 0.3 }]}>
      <Text testID="player-name" style={nightText}>{p.name}</Text>
      {isCaptain(p.id) ? <Text style={styles.armband}>C</Text> : null}
    </Pressable>
    </Draggable>
  );

  const team = (side: TeamSide) => {
    const members = players.filter((p) => places[p.id]?.team === side);
    return (
      <View key={side} ref={teamRefs[side]} collapsable={false} style={styles.team}>
        <View style={styles.teamHeader}>
          <Text style={[styles.teamName, { color: TEAM_COLORS[side] }]}>
            {tr.teams.teamName[side]} · {members.length}
          </Text>
          <View style={styles.headerActions}>
            {editable ? (
              <Pressable
                accessibilityLabel={tr.captain.pick(side)}
                onPress={() => {
                  setSelected(null);
                  setCaptainError(false);
                  setCaptainPick(captainPick === side ? null : side);
                }}
                style={[styles.formation, captainPick === side && styles.chipOn]}>
                <Text style={nightText}>{tr.captain.pickShort}</Text>
              </Pressable>
            ) : null}
            {editable && selected ? (
              <Pressable accessibilityLabel={tr.teams.moveTo(side)} onPress={() => placeSelected(side, null)} style={styles.small}>
                <Text style={nightText}>+</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        {captainMode && side !== captainOf ? <Text style={styles.hint}>{tr.captain.otherTeam}</Text> : null}
        {captainPick === side ? <Text style={styles.pickHint}>{tr.captain.pickHint}</Text> : null}
        {captainPick === side && captainError ? <Text style={styles.error}>{tr.captain.needsAccount}</Text> : null}
        <View style={styles.row}>
          {options.map((f) => (
            <Pressable key={f} disabled={!canEdit(side)} onPress={() => changeFormation(side, f)} style={[styles.formation, formation[side] === f && styles.chipOn]}>
              <Text style={nightText}>{f === CUSTOM ? tr.teams.custom : f}</Text>
            </Pressable>
          ))}
        </View>
        {canEdit(side) && formation[side] === CUSTOM ? <Text style={styles.hint}>{tr.teams.customHint}</Text> : null}
        <Pitch
          ref={pitchRefs[side]}
          formation={formation[side]}
          color={TEAM_COLORS[side]}
          players={members.map((m) => ({ id: m.id, name: m.name, slot: places[m.id].slot }))}
          testID={`pitch-${side}`}
          selectedId={selected}
          onSlotPress={canEdit(side) ? (slot) => pressSlot(side, slot) : undefined}
          onPitchPress={canEdit(side) && selected ? (x, y) => pressSlot(side, pitchPlace(formation[side], x, y)) : undefined}
          draggingId={dragging}
          captainIds={[captains.A, captains.B]}
          wrapToken={canEdit(side) ? (id, token) => <Draggable id={id} enabled={pairing === false && !captainPick} handlers={drag} scroll={scroll}>{token}</Draggable> : undefined}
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

  const saveMine = () => {
    const side = captainOf!;
    const slots = players.filter((p) => places[p.id]?.team === side).map((p) => ({ participant_id: p.id, slot: places[p.id].slot }));
    onSaveMyTeam?.(formation[side], slots);
  };

  const save = () => {
    const assignments: Assignment[] = players
      .filter((p) => places[p.id]?.team)
      .map((p) => ({ participant_id: p.id, team: places[p.id].team!, slot: places[p.id].slot }));
    onSave(assignments, formation.A, formation.B, captains);
  };

  const ghost = dragging ? byId.get(dragging) : null;

  return (
    <View ref={containerRef} collapsable={false} style={styles.container}>
      {odds ? (
        <View style={{ gap: 6 }}>
          <View style={styles.oddsBar}>
            <View style={{ flex: odds.pA, backgroundColor: TEAM_COLORS.A }} />
            <View style={{ flex: odds.pDraw, backgroundColor: night.textFaint }} />
            <View style={{ flex: odds.pB, backgroundColor: TEAM_COLORS.B }} />
          </View>
          <Text testID="odds" style={styles.hint}>{tr.teams.odds(odds.pA, odds.pDraw, odds.pB)}</Text>
        </View>
      ) : null}
      {captainMode ? <Text style={styles.hint}>{tr.captain.yourTeam(tr.teams.teamName[captainOf!])}</Text> : null}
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
      {editable || unassigned.length ? (
        // Hep yerinde durur: sürükleme başlayınca belirseydi sahalar parmağın altından kayardı.
        <View ref={unassignedRef} collapsable={false} style={[styles.dropZone, dragging && styles.dropZoneOn]}>
          <View style={styles.teamHeader}>
            <Text style={styles.teamName}>{tr.match.unassigned}</Text>
            {editable && selected ? (
              <Pressable accessibilityLabel={tr.teams.unassign} onPress={() => placeSelected(null, null)} style={styles.small}>
                <Text style={nightText}>−</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.row} testID="unassigned">
            {unassigned.length ? unassigned.map(chip) : <Text style={styles.hint}>{tr.teams.allPlaced}</Text>}
          </View>
        </View>
      ) : null}
      {team('A')}
      {team('B')}
      {editable || captainMode ? (
        <Pressable accessibilityRole="button" disabled={saving} onPress={captainMode ? saveMine : save} style={styles.save}>
          <Text style={styles.saveText}>{tr.common.save}</Text>
        </Pressable>
      ) : null}
      {ghost ? (
        <Animated.View pointerEvents="none" style={[styles.ghost, ghostStyle]}>
          <Text numberOfLines={1} style={styles.ghostText}>{ghost.name}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  oddsBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: night.fill },
  container: { gap: 16, padding: 20 },
  hint: { color: night.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flex: 1, ...glass, borderRadius: radius.pill, height: 46, alignItems: 'center', justifyContent: 'center' },
  team: { gap: 10, ...glass, borderRadius: radius.card, padding: 14 },
  teamHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  teamName: { fontSize: 17, fontWeight: '700', color: night.text },
  small: { ...glass, borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  formation: { ...glass, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chip: { ...glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center' },
  pair: { flexDirection: 'row', gap: 6 },
  chipOn: { backgroundColor: night.greenTint, borderColor: night.green },
  save: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center', ...primaryGlow },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 17 },
  headerActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  armband: {
    marginLeft: 6, fontSize: 11, fontWeight: '800', color: '#0F1513', backgroundColor: '#F2C94C',
    borderRadius: 8, overflow: 'hidden', paddingHorizontal: 5, paddingVertical: 1,
  },
  error: { color: '#F28B82' },
  pickHint: { color: '#F2C94C', fontWeight: '600' },
  dropZone: { borderWidth: 1, borderStyle: 'dashed', borderColor: 'transparent', borderRadius: radius.card, padding: 10, gap: 8, minHeight: 56 },
  dropZoneOn: { borderColor: night.textMuted },
  ghost: {
    position: 'absolute', left: 0, top: 0, width: 80, height: 36, borderRadius: 18, backgroundColor: night.green,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, boxShadow: '0px 6px 18px rgba(0,0,0,0.45)',
  },
  ghostText: { color: '#0F1513', fontWeight: '800', fontSize: 13 },
}));

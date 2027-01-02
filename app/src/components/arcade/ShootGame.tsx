import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import {
  ballAt, freekickSetup, keeperDive, keeperReach, keeperSway, LIFT, project, shotOutcome, shotPoints, swipeToShot, WALL_AT,
  type Geo, type Outcome, type Point, type Shot, type SwipePoint,
} from '@/domain/arcade';
import { useFrame } from '@/hooks/useFrame';
import { tr } from '@/i18n/tr';
import { Ball, Field, Keeper, WallView } from './Stage';

const NEXT_MS = 950;
/** Kaleci vuruştan bu kadar (uçuşun oranı) sonra hareketlenir. */
const REACT_AT = 0.2;

type Flight = { shot: Shot; outcome: Outcome; t0: number; keeper: number; dive: Point; reported: boolean };
export type GameProps = { geo: Geo; level: number; active: boolean; onResult: (points: number, label: string) => void };

/** Penaltı atma ve frikik: topu parmakla fırlat. */
export function ShootGame({ mode, geo, level, active, onResult }: GameProps & { mode: 'penalty' | 'freekick' }) {
  const [setup, setSetup] = useState(() => (mode === 'freekick' ? freekickSetup(0) : { from: 0, wall: null }));
  const flight = useRef<Flight | null>(null);
  const swipe = useRef<SwipePoint[]>([]);
  const keeperNow = useRef(0);
  const start = project(geo, { x: setup.from, y: 0 }, 0);
  const bx = useSharedValue(start.x);
  const by = useSharedValue(start.y);
  const bs = useSharedValue(1);
  const kx = useSharedValue(geo.cx);
  const ky = useSharedValue(geo.goalLine - geo.goalH * 0.36);
  const tilt = useSharedValue(0);

  const placeBall = (p: Point, t: number) => {
    const s = project(geo, p, t);
    bx.value = s.x;
    by.value = s.y;
    bs.value = s.scale;
  };
  const placeKeeper = (x: number, y: number, deg: number) => {
    kx.value = geo.cx + (x * geo.goalW) / 2;
    ky.value = geo.goalLine - Math.max(y, 0.3) * geo.goalH;
    tilt.value = deg;
  };

  useFrame((now) => {
    const f = flight.current;
    if (!f) {
      keeperNow.current = keeperSway(now, level);
      placeKeeper(keeperNow.current, 0.36, 0);
      placeBall({ x: setup.from, y: 0 }, 0);
      return;
    }
    const t = (now - f.t0) / f.shot.flight;
    const end = f.outcome === 'wall' ? WALL_AT : f.outcome === 'out' ? 1.2 : 1;
    placeBall(ballAt(f.shot, Math.min(t, end)), Math.min(t, end));
    const k = Math.max(0, Math.min(1, (t - REACT_AT) / (1 - REACT_AT)));
    placeKeeper(f.keeper + (f.dive.x - f.keeper) * k, 0.36 + (f.dive.y - 0.36) * k, Math.max(-75, Math.min(75, (f.dive.x - f.keeper) * 85)) * k);
    if (t >= end && !f.reported) {
      f.reported = true;
      onResult(shotPoints(mode, f.outcome), tr.arcade.results[f.outcome]);
    }
    if (now - f.t0 > f.shot.flight * end + NEXT_MS) {
      flight.current = null;
      if (mode === 'freekick') setSetup(freekickSetup(level));
    }
  }, active);

  const track = (e: GestureResponderEvent) => swipe.current.push({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now() });
  const release = (e: GestureResponderEvent) => {
    track(e);
    const points = swipe.current;
    swipe.current = [];
    if (!active || flight.current) return;
    const shot = swipeToShot(points, geo, setup.from, LIFT[mode]);
    if (!shot) return;
    const keeper = keeperNow.current;
    const reach = keeperReach(level, shot.flight);
    const outcome = shotOutcome(shot, keeper, reach, setup.wall);
    flight.current = { shot, outcome, t0: Date.now(), keeper, dive: keeperDive(keeper, reach, shot.target, outcome === 'saved'), reported: false };
  };

  return (
    <View
      testID="stage"
      accessible
      accessibilityLabel={tr.arcade.games[mode].how}
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        swipe.current = [];
        track(e);
      }}
      onResponderMove={track}
      onResponderRelease={release}>
      <Field geo={geo}>
        <Keeper x={kx} y={ky} tilt={tilt} geo={geo} />
        {setup.wall ? <WallView wall={setup.wall} geo={geo} /> : null}
        <Ball x={bx} y={by} scale={bs} size={geo.ball} />
      </Field>
    </View>
  );
}

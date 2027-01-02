import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { ballAt, BASE_POINTS, gloveRadius, gloveSaves, incomingShot, project, toGoal, type Shot } from '@/domain/arcade';
import { useFrame } from '@/hooks/useFrame';
import { tr } from '@/i18n/tr';
import type { GameProps } from './ShootGame';
import { Ball, Field, Gloves } from './Stage';

const NEXT_MS = 800;
/** Eldiven parmağın biraz üstünde durur ki görünsün. */
const FINGER_GAP = 26;

/** Penaltı kurtarma: eldiveni topun gittiği yere götür. */
export function SaveGame({ geo, level, active, onResult }: GameProps) {
  const shot = useRef<{ shot: Shot; t0: number; reported: boolean } | null>(null);
  const nextAt = useRef(0);
  const [r, setR] = useState(() => gloveRadius(0));
  const glove = useRef({ x: geo.cx, y: geo.goalLine - geo.goalH * 0.45 });
  const gx = useSharedValue(geo.cx);
  const gy = useSharedValue(geo.goalLine - geo.goalH * 0.45);
  const bx = useSharedValue(geo.cx);
  const by = useSharedValue(geo.ballY);
  const bs = useSharedValue(1);

  useFrame((now) => {
    if (!nextAt.current) nextAt.current = now + 1100;
    if (!shot.current) {
      bx.value = geo.cx;
      by.value = geo.ballY;
      bs.value = 1;
      if (now >= nextAt.current) shot.current = { shot: incomingShot(level), t0: now, reported: false };
      return;
    }
    const s = shot.current;
    const t = Math.min((now - s.t0) / s.shot.flight, 1);
    const p = project(geo, ballAt(s.shot, t), t);
    bx.value = p.x;
    by.value = p.y;
    bs.value = p.scale;
    if (t >= 1 && !s.reported) {
      s.reported = true;
      const saved = gloveSaves(toGoal(geo, glove.current), s.shot.target, r);
      onResult(saved ? BASE_POINTS.save : 0, saved ? tr.arcade.results.save : tr.arcade.results.conceded);
    }
    if (now - s.t0 > s.shot.flight + NEXT_MS) {
      shot.current = null;
      setR(gloveRadius(level));
      // Vuruş anı ezberlenmesin diye bekleme değişir.
      nextAt.current = now + 300 + Math.random() * 700;
    }
  }, active);

  const move = (e: GestureResponderEvent) => {
    const x = Math.max(geo.cx - geo.goalW / 2, Math.min(geo.cx + geo.goalW / 2, e.nativeEvent.locationX));
    const y = Math.max(geo.goalTop, Math.min(geo.goalLine, e.nativeEvent.locationY - FINGER_GAP));
    glove.current = { x, y };
    gx.value = x;
    gy.value = y;
  };

  return (
    <View
      testID="stage"
      accessible
      accessibilityLabel={tr.arcade.games.save.how}
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={move}
      onResponderMove={move}>
      <Field geo={geo}>
        <Gloves x={gx} y={gy} size={r * geo.goalW} />
        <Ball x={bx} y={by} scale={bs} size={geo.ball} />
      </Field>
    </View>
  );
}

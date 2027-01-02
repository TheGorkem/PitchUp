import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { juggleRadius, newJuggle, stepJuggle, tapJuggle } from '@/domain/arcade';
import { useFrame } from '@/hooks/useFrame';
import { tr } from '@/i18n/tr';
import { Ball } from './Stage';

/** Top sektirme: düşen topa dokun. */
export function JuggleGame({ w, h, active, onTouch, onOver }: { w: number; h: number; active: boolean; onTouch: (touches: number) => void; onOver: () => void }) {
  const state = useRef(newJuggle(w, h));
  const [size] = useState(() => juggleRadius(w, 0) * 2);
  const x = useSharedValue(w / 2);
  const y = useSharedValue(h * 0.45);
  const scale = useSharedValue(1);

  useFrame((_now, dt) => {
    const was = state.current;
    const s = stepJuggle(was, dt, w, h);
    state.current = s;
    x.value = s.x;
    y.value = s.y;
    scale.value = (juggleRadius(w, s.touches) * 2) / size;
    if (s.over && !was.over) onOver();
  }, active);

  const tap = (e: GestureResponderEvent) => {
    if (!active) return;
    const s = tapJuggle(state.current, { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }, w, h);
    if (s === state.current) return;
    state.current = s;
    onTouch(s.touches);
  };

  return (
    <View testID="stage" accessible accessibilityLabel={tr.arcade.games.juggle.how} style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onResponderGrant={tap}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0E2A3B' }]} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.05, backgroundColor: '#237747' }} />
        <Ball x={x} y={y} scale={scale} size={size} />
      </View>
    </View>
  );
}

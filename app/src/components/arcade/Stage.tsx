import type { ReactNode } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { Geo, Wall } from '@/domain/arcade';

/** Oyun sahasının çizimleri. Çim, kale ve forma renkleri temadan bağımsızdır. */
const GRASS = '#1E6B3F';
const GRASS_ALT = '#237747';
const NIGHT = '#0E2A3B';
const WHITE = '#F7FAF8';
const SKIN = '#E3B48C';
const KEEPER = '#F4C542';
const WALL_KIT = '#C4423B';

/** Çim ve kale. */
export function Field({ geo, children }: { geo: Geo; children?: ReactNode }) {
  const left = geo.cx - geo.goalW / 2;
  const stripe = (geo.h - geo.goalLine) / 6;
  const post = Math.max(5, geo.goalW * 0.018);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: NIGHT }]} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: geo.goalLine + i * stripe, height: stripe + 1, backgroundColor: i % 2 ? GRASS_ALT : GRASS }} />
      ))}
      {/* Ağ */}
      <View style={{ position: 'absolute', left, top: geo.goalTop, width: geo.goalW, height: geo.goalH, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
        {Array.from({ length: 15 }, (_, i) => (
          <View key={`v${i}`} style={{ position: 'absolute', top: 0, bottom: 0, left: `${((i + 1) / 16) * 100}%`, width: 1, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <View key={`h${i}`} style={{ position: 'absolute', left: 0, right: 0, top: `${((i + 1) / 7) * 100}%`, height: 1, backgroundColor: 'rgba(255,255,255,0.16)' }} />
        ))}
      </View>
      {/* Direkler */}
      <View style={{ position: 'absolute', left: left - post, top: geo.goalTop - post, width: geo.goalW + post * 2, height: geo.goalH + post, borderWidth: post, borderBottomWidth: 0, borderColor: WHITE, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: geo.goalLine, height: 2, backgroundColor: 'rgba(255,255,255,0.7)' }} />
      {children}
    </View>
  );
}

/** x, y topun merkezi (piksel). */
export function Ball({ x, y, scale, size }: { x: SharedValue<number>; y: SharedValue<number>; scale: SharedValue<number>; size: number }) {
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - size / 2 }, { translateY: y.value - size / 2 }, { scale: scale.value }, { rotate: `${x.value * 1.5 + y.value}deg` }],
  }));
  return (
    <Animated.View testID="ball" style={[styles.ball, { width: size, height: size, borderRadius: size / 2 }, anim]}>
      <View style={[styles.patch, { width: size * 0.34, height: size * 0.34, borderRadius: size * 0.1, top: size * 0.33, left: size * 0.33 }]} />
      {[[0.38, -0.12], [0.86, 0.3], [0.68, 0.84], [0.08, 0.84], [-0.1, 0.3]].map(([l, t], i) => (
        <View key={i} style={[styles.patch, { width: size * 0.24, height: size * 0.24, borderRadius: size * 0.08, left: size * l, top: size * t }]} />
      ))}
    </Animated.View>
  );
}

/** Kaleci: x, y gövdenin merkezi (piksel), tilt dalış açısı (derece). */
export function Keeper({ x, y, tilt, geo }: { x: SharedValue<number>; y: SharedValue<number>; tilt: SharedValue<number>; geo: Geo }) {
  const h = geo.goalH * 0.72;
  const w = h * 0.62;
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - w / 2 }, { translateY: y.value - h / 2 }, { rotate: `${tilt.value}deg` }],
  }));
  const arm = (side: 'left' | 'right') => (
    <View style={{ position: 'absolute', top: -h * 0.02, [side]: 0, width: w * 0.17, height: h * 0.46, borderRadius: w * 0.1, backgroundColor: KEEPER, transform: [{ rotate: side === 'left' ? '-18deg' : '18deg' }] }}>
      <View style={{ width: w * 0.24, height: w * 0.24, left: -w * 0.035, top: -w * 0.08, borderRadius: w * 0.12, backgroundColor: WHITE }} />
    </View>
  );
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, anim]}>
      {arm('left')}
      {arm('right')}
      <Figure w={w} h={h} kit={KEEPER} shorts="#22313A" />
    </Animated.View>
  );
}

function Figure({ w, h, kit, shorts }: { w: number; h: number; kit: string; shorts: string }) {
  const leg = { position: 'absolute', top: h * 0.68, width: w * 0.16, height: h * 0.32, backgroundColor: SKIN, borderBottomWidth: h * 0.07, borderColor: '#14181A', borderRadius: 2 } as const;
  return (
    <>
      <View style={{ position: 'absolute', left: w * 0.36, top: h * 0.02, width: w * 0.28, height: w * 0.3, borderRadius: w * 0.14, backgroundColor: SKIN, borderTopWidth: w * 0.09, borderColor: '#3A2618' }} />
      <View style={[leg, { left: w * 0.3 }]} />
      <View style={[leg, { left: w * 0.54 }]} />
      <View style={{ position: 'absolute', left: w * 0.24, top: h * 0.21, width: w * 0.52, height: h * 0.36, borderRadius: w * 0.1, backgroundColor: kit }} />
      <View style={{ position: 'absolute', left: w * 0.25, top: h * 0.54, width: w * 0.5, height: h * 0.19, borderRadius: 3, backgroundColor: shorts }} />
    </>
  );
}

/** Baraj, topun yolunun ortasında durur; ölçüleri çarpışma hesabıyla aynıdır. */
export function WallView({ wall, geo }: { wall: Wall; geo: Geo }) {
  const width = wall.half * geo.goalW;
  const height = wall.height * geo.goalH;
  const ground = (geo.ballY + geo.goalLine) / 2;
  const n = 3;
  return (
    <View testID="wall" style={{ position: 'absolute', left: geo.cx + (wall.x * geo.goalW) / 2 - width / 2, top: ground - height, width, height, flexDirection: 'row' }}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ width: width / n, height }}>
          {/* Omuz omuza dursunlar diye figür kutudan geniş çizilir. */}
          <View style={{ position: 'absolute', left: -(width / n) * 0.45, width: (width / n) * 1.9, height }}>
            <Figure w={(width / n) * 1.9} h={height} kit={WALL_KIT} shorts={WHITE} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Oyuncunun eldivenleri (kurtarma oyunu). */
export function Gloves({ x, y, size }: { x: SharedValue<number>; y: SharedValue<number>; size: number }) {
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - size / 2 }, { translateY: y.value - size / 2 }] }));
  return (
    <Animated.View testID="gloves" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(244,197,66,0.22)', borderWidth: 2, borderColor: KEEPER, alignItems: 'center', justifyContent: 'center' }, anim]}>
      <Text style={{ fontSize: size * 0.5 }} allowFontScaling={false}>🧤</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ball: { position: 'absolute', left: 0, top: 0, backgroundColor: '#FFFFFF', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)' },
  patch: { position: 'absolute', backgroundColor: '#1B2022' },
});

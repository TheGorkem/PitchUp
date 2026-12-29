import type { Position } from './types';

export type FormationKey = string; // "2-3-1": defans-orta-forvet, kaleci hariç
export type Slot = { id: string; x: number; y: number; position: Position };

/** Takım başı oyuncu sayısına göre hazır dizilişler. */
export const FORMATIONS: Record<number, FormationKey[]> = {
  5: ['2-2', '1-2-1'],
  6: ['2-2-1', '3-1-1'],
  7: ['2-3-1', '3-2-1', '2-2-2'],
  8: ['3-3-1', '2-3-2'],
};

const FALLBACK: Record<number, FormationKey> = { 4: '2-1', 9: '3-3-2', 10: '3-4-2', 11: '4-4-2' };

export function defaultFormation(n: number): FormationKey {
  return FORMATIONS[n]?.[0] ?? FALLBACK[n] ?? `${n - 1}`;
}

export function formationsFor(n: number): FormationKey[] {
  return FORMATIONS[n] ?? [defaultFormation(n)];
}

/**
 * Saha yerleri: x soldan sağa, y kendi kalesinden (1) rakip kaleye (0), 0–1 aralığında.
 * İlk sıra defans, son sıra forvet, aradakiler orta saha.
 */
export function slotsFor(key: FormationKey): Slot[] {
  const lines = key.split('-').map(Number);
  const slots: Slot[] = [{ id: 'gk', x: 0.5, y: 0.92, position: 'gk' }];
  lines.forEach((count, li) => {
    const position: Position = li === 0 ? 'def' : li === lines.length - 1 ? 'fwd' : 'mid';
    const y = lines.length === 1 ? 0.5 : 0.72 - (li * (0.72 - 0.18)) / (lines.length - 1);
    for (let k = 0; k < count; k++) {
      slots.push({ id: `l${li}-${k}`, x: (k + 1) / (count + 1), y, position });
    }
  });
  return slots;
}

/** Serbest diziliş: kaleci kalede ('gk'), diğerleri sahada bırakıldıkları yerde ("c:x:y"). */
export const CUSTOM: FormationKey = 'custom';
export type Place = { team: 'A' | 'B' | null; slot: string | null };

const clamp = (v: number) => Math.min(0.94, Math.max(0.06, v));
const round2 = (v: number) => clamp(v).toFixed(2);

export function customSlotId(x: number, y: number): string {
  return `c:${round2(x)}:${round2(y)}`;
}

function customPosition(y: number): Position {
  return y > 0.55 ? 'def' : y > 0.33 ? 'mid' : 'fwd';
}

/** Bir yerin sahadaki noktası; bilinmeyen yer için null. */
export function slotPoint(formation: FormationKey, slotId: string | null): Slot | null {
  if (!slotId) return null;
  if (slotId === 'gk') return { id: 'gk', x: 0.5, y: 0.92, position: 'gk' };
  const m = /^c:([\d.]+):([\d.]+)$/.exec(slotId);
  if (m) {
    const x = Number(m[1]);
    const y = Number(m[2]);
    return { id: slotId, x, y, position: customPosition(y) };
  }
  if (formation === CUSTOM) return null;
  return slotsFor(formation).find((s) => s.id === slotId) ?? null;
}

/** Sahada çizilecek yerler. Serbest dizilişte kaleci yeri ve oyuncuların kendi yerleri. */
export function pitchSlots(formation: FormationKey, playerSlots: (string | null)[]): Slot[] {
  if (formation !== CUSTOM) return slotsFor(formation);
  const own = playerSlots.filter((s): s is string => !!s && s !== 'gk');
  return [slotPoint(CUSTOM, 'gk')!, ...own.map((s) => slotPoint(CUSTOM, s)).filter((s): s is Slot => !!s)];
}

/** Bırakılan noktaya en yakın yer. */
export function nearestSlot(slots: Slot[], x: number, y: number): string {
  let best = slots[0];
  let bestD = Infinity;
  for (const s of slots) {
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best.id;
}

/** Hazır dizilişten serbeste geçerken oyuncular durdukları yerde kalır. */
export function toCustom(formation: FormationKey, slots: Record<string, string | null>): Record<string, string | null> {
  return Object.fromEntries(
    Object.entries(slots).map(([id, s]) => {
      const p = slotPoint(formation, s);
      return [id, !p ? null : p.id === 'gk' ? 'gk' : customSlotId(p.x, p.y)];
    }),
  );
}

/**
 * Oyuncuyu bir yere bırakır. Yer doluysa: sürüklenen oyuncu bir takımdan geliyorsa iki oyuncu
 * takım ve yer değiştirir; takımsızdan geliyorsa eski oyuncu takımında yersiz kalır.
 */
export function applyDrop(places: Record<string, Place>, playerId: string, target: Place): Record<string, Place> {
  const from = places[playerId] ?? { team: null, slot: null };
  const next = { ...places, [playerId]: target };
  if (!target.team || !target.slot) return next;
  const occupant = Object.keys(places).find(
    (id) => id !== playerId && places[id].team === target.team && places[id].slot === target.slot,
  );
  if (occupant) next[occupant] = from.team ? { team: from.team, slot: from.slot } : { team: target.team, slot: null };
  return next;
}

export type Rect = { x: number; y: number; width: number; height: number };
export type DropZones = {
  pitch: Partial<Record<'A' | 'B', Rect>>;
  team: Partial<Record<'A' | 'B', Rect>>;
  unassigned?: Rect | null;
};

const inside = (r: Rect | null | undefined, x: number, y: number) =>
  !!r && x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;

/** Sahadaki bir noktanın (0–1) takım dizilişinde karşılığı: hazır dizilişte en yakın yer, serbestte o nokta. */
export function pitchPlace(formation: FormationKey, fx: number, fy: number): string {
  if (formation !== CUSTOM) return nearestSlot(slotsFor(formation), fx, fy);
  return fy > 0.82 && Math.abs(fx - 0.5) < 0.22 ? 'gk' : customSlotId(fx, fy);
}

/**
 * Sürüklenen oyuncunun bırakıldığı ekran noktasını takım ve yere çevirir.
 * Önce saha, sonra takım kartı, sonra takımsızlar alanı; hiçbiri değilse undefined (bırakma iptal).
 */
export function resolveDrop(zones: DropZones, formations: Record<'A' | 'B', FormationKey>, x: number, y: number): Place | undefined {
  for (const team of ['A', 'B'] as const) {
    const r = zones.pitch[team];
    if (!r || !inside(r, x, y)) continue;
    return { team, slot: pitchPlace(formations[team], (x - r.x) / r.width, (y - r.y) / r.height) };
  }
  for (const team of ['A', 'B'] as const) if (inside(zones.team[team], x, y)) return { team, slot: null };
  if (inside(zones.unassigned, x, y)) return { team: null, slot: null };
  return undefined;
}

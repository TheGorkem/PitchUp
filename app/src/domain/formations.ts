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

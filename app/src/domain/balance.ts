import type { Position } from './types';

export type BalancePlayer = { id: string; rating: number | null; position: Position | null };
export type Teams = { A: string[]; B: string[] };

const byRatingThenId = (val: (p: BalancePlayer) => number) => (a: BalancePlayer, b: BalancePlayer) =>
  val(b) - val(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * İki takımın toplam puanını en yakın hale getirir. Puanı olmayan oyuncu `groupMean` sayılır.
 * İki veya daha fazla kaleci varsa en yüksek puanlı iki kaleci ayrı takımlara konur.
 * Deterministik: aynı oyuncu kümesi, giriş sırasından bağımsız olarak aynı sonucu verir.
 */
export function balanceTeams(players: BalancePlayer[], groupMean: number): Teams & { diff: number } {
  const val = (p: BalancePlayer) => p.rating ?? groupMean;
  const sorted = [...players].sort(byRatingThenId(val));
  const capA = Math.ceil(players.length / 2);
  const capB = players.length - capA;
  const A: BalancePlayer[] = [];
  const B: BalancePlayer[] = [];
  const locked = new Set<string>();

  const keepers = sorted.filter((p) => p.position === 'gk');
  if (keepers.length >= 2 && capB > 0) {
    A.push(keepers[0]);
    B.push(keepers[1]);
    locked.add(keepers[0].id).add(keepers[1].id);
  }
  const total = (t: BalancePlayer[]) => t.reduce((s, p) => s + val(p), 0);
  for (const p of sorted) {
    if (locked.has(p.id)) continue;
    const aFull = A.length >= capA;
    const bFull = B.length >= capB;
    if (bFull || (!aFull && total(A) <= total(B))) A.push(p);
    else B.push(p);
  }

  // Tek oyuncu takaslarıyla farkı azalt (kilitli kaleciler hariç).
  for (;;) {
    const diff = total(A) - total(B);
    let best: { i: number; j: number; d: number } | null = null;
    for (let i = 0; i < A.length; i++) {
      if (locked.has(A[i].id)) continue;
      for (let j = 0; j < B.length; j++) {
        if (locked.has(B[j].id)) continue;
        const d = Math.abs(diff - 2 * (val(A[i]) - val(B[j])));
        if (d < Math.abs(diff) - 1e-9 && (!best || d < best.d - 1e-9)) best = { i, j, d };
      }
    }
    if (!best) break;
    [A[best.i], B[best.j]] = [B[best.j], A[best.i]];
  }

  const ids = (t: BalancePlayer[]) => [...t].sort(byRatingThenId(val)).map((p) => p.id);
  return { A: ids(A), B: ids(B), diff: Math.abs(total(A) - total(B)) };
}

/** Rastgele karıştırıp ikiye böler (Fisher–Yates). */
export function randomTeams(players: BalancePlayer[], rng: () => number = Math.random): Teams {
  const ids = players.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const half = Math.ceil(ids.length / 2);
  return { A: ids.slice(0, half), B: ids.slice(half) };
}

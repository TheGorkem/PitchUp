import type { Position } from './types';

export type BalancePlayer = { id: string; rating: number | null; position: Position | null };
export type Teams = { A: string[]; B: string[] };

const byRatingThenId = (val: (p: BalancePlayer) => number) => (a: BalancePlayer, b: BalancePlayer) =>
  val(b) - val(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export type Pair = [string, string];

/** Kilitlerden birlikte kalacak grupları çıkarır; bir takıma sığmayan grup tek kişilere bölünür. */
function unitsOf(players: BalancePlayer[], pairs: Pair[], maxSize: number): BalancePlayer[][] {
  const parent = new Map(players.map((p) => [p.id, p.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
  for (const [a, b] of pairs) {
    if (!parent.has(a) || !parent.has(b)) continue;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }
  const groups = new Map<string, BalancePlayer[]>();
  for (const p of players) groups.set(find(p.id), [...(groups.get(find(p.id)) ?? []), p]);
  return [...groups.values()].flatMap((g) => (g.length > maxSize ? g.map((p) => [p]) : [g]));
}

/**
 * İki takımın toplam puanını en yakın hale getirir. Puanı olmayan oyuncu `groupMean` sayılır.
 * `pairs` ile "bu ikisi aynı takımda" kilitleri verilir; kilitli oyuncular birlikte taşınır.
 * İki veya daha fazla kaleci varsa (kilitle aynı gruba bağlanmadıkça) en yüksek puanlı ikisi ayrı takımlara konur.
 * Deterministik: aynı oyuncu kümesi, giriş sırasından bağımsız olarak aynı sonucu verir.
 */
export function balanceTeams(players: BalancePlayer[], groupMean: number, pairs: Pair[] = []): Teams & { diff: number } {
  const val = (p: BalancePlayer) => p.rating ?? groupMean;
  const capA = Math.ceil(players.length / 2);
  const capB = players.length - capA;
  const minId = (u: BalancePlayer[]) => u.reduce((m, p) => (p.id < m ? p.id : m), u[0].id);
  const uval = (u: BalancePlayer[]) => u.reduce((s, p) => s + val(p), 0);
  const units = unitsOf(players, pairs, Math.max(capB, 1)).sort(
    (a, b) => b.length - a.length || uval(b) - uval(a) || (minId(a) < minId(b) ? -1 : 1),
  );

  const A: BalancePlayer[][] = [];
  const B: BalancePlayer[][] = [];
  const locked = new Set<BalancePlayer[]>();
  const size = (t: BalancePlayer[][]) => t.reduce((s, u) => s + u.length, 0);
  const total = (t: BalancePlayer[][]) => t.reduce((s, u) => s + uval(u), 0);

  const keepers = [...players].sort(byRatingThenId(val)).filter((p) => p.position === 'gk');
  if (keepers.length >= 2 && capB > 0) {
    const uk = keepers.map((k) => units.find((u) => u.includes(k))!);
    const [u1, u2] = [uk[0], uk.find((u) => u !== uk[0])];
    if (u2 && u1.length <= capA && u2.length <= capB) {
      A.push(u1);
      B.push(u2);
      locked.add(u1).add(u2);
    }
  }
  for (const u of units) {
    if (locked.has(u)) continue;
    const aFits = size(A) + u.length <= capA;
    const bFits = size(B) + u.length <= capB;
    if (aFits && (!bFits || total(A) <= total(B))) A.push(u);
    else if (bFits) B.push(u);
    else {
      // sığmıyor: kilidi bozmak zorundayız, tek tek yerleştir
      for (const p of u) (size(A) < capA ? A : B).push([p]);
    }
  }

  // Aynı boydaki grupların takasıyla farkı azalt (kilitli kaleciler hariç).
  for (;;) {
    const diff = total(A) - total(B);
    let best: { i: number; j: number; d: number } | null = null;
    for (let i = 0; i < A.length; i++) {
      if (locked.has(A[i])) continue;
      for (let j = 0; j < B.length; j++) {
        if (locked.has(B[j]) || A[i].length !== B[j].length) continue;
        const d = Math.abs(diff - 2 * (uval(A[i]) - uval(B[j])));
        if (d < Math.abs(diff) - 1e-9 && (!best || d < best.d - 1e-9)) best = { i, j, d };
      }
    }
    if (!best) break;
    [A[best.i], B[best.j]] = [B[best.j], A[best.i]];
  }

  const ids = (t: BalancePlayer[][]) => t.flat().sort(byRatingThenId(val)).map((p) => p.id);
  return { A: ids(A), B: ids(B), diff: Math.abs(total(A) - total(B)) };
}

/** Rastgele karıştırıp ikiye böler (Fisher–Yates); kilitli gruplar birlikte kalır. */
export function randomTeams(players: BalancePlayer[], rng: () => number = Math.random, pairs: Pair[] = []): Teams {
  const capA = Math.ceil(players.length / 2);
  const units = unitsOf(players, pairs, Math.max(players.length - capA, 1));
  for (let i = units.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [units[i], units[j]] = [units[j], units[i]];
  }
  // büyük gruplar önce yerleşsin ki sığmama olmasın; sıra içi rastgelelik korunur
  units.sort((a, b) => b.length - a.length);
  const A: string[] = [];
  const B: string[] = [];
  for (const u of units) {
    const ids = u.map((p) => p.id);
    const toA = A.length + ids.length <= capA && (B.length + ids.length > players.length - capA || rng() < 0.5);
    if (toA) A.push(...ids);
    else if (B.length + ids.length <= players.length - capA) B.push(...ids);
    else for (const id of ids) (A.length < capA ? A : B).push(id);
  }
  return { A, B };
}

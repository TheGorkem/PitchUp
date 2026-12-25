/** Turnuva: lig (herkes herkesle) ve eleme. Takımlar 0..n-1 sırasıyla anılır. */
export type Format = 'league' | 'knockout';
export type Fixture = {
  round: number;
  slot: number;
  home: number | null;
  away: number | null;
  homeScore: number | null;
  awayScore: number | null;
  /** Elemede berabere bitince penaltıyla geçen takım. */
  winner?: number | null;
};

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 16;

/** Herkes herkesle bir kez (çember yöntemi). Tek sayıda takımda her tur biri bay geçer. */
export function leagueFixtures(n: number): Fixture[] {
  const ids: (number | null)[] = Array.from({ length: n }, (_, i) => i);
  if (n % 2) ids.push(null);
  const m = ids.length;
  const out: Fixture[] = [];
  for (let r = 0; r < m - 1; r++) {
    let slot = 0;
    for (let i = 0; i < m / 2; i++) {
      const a = ids[i];
      const b = ids[m - 1 - i];
      if (a === null || b === null) continue;
      // ev sahibi her tur değişsin
      const [home, away] = (r + i) % 2 ? [b, a] : [a, b];
      out.push({ round: r + 1, slot: slot++, home, away, homeScore: null, awayScore: null });
    }
    ids.splice(1, 0, ids.pop()!);
  }
  return out;
}

export const bracketSize = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));

/** Eleme tablosu: ilk tur eşleşmeleri (baştaki takımlar bay geçer), sonraki turlar boş. */
export function knockoutFixtures(n: number): Fixture[] {
  const size = bracketSize(n);
  const byes = size - n;
  const out: Fixture[] = [];
  // İlk `byes` takım tek başına (bay), kalanlar sırayla eşleşir.
  const firstRound: [number, number | null][] = [];
  for (let i = 0; i < byes; i++) firstRound.push([i, null]);
  for (let i = byes; i < n; i += 2) firstRound.push([i, i + 1]);
  firstRound.forEach(([home, away], slot) => out.push({ round: 1, slot, home, away, homeScore: null, awayScore: null }));
  const rounds = Math.log2(size);
  for (let r = 2; r <= rounds; r++) {
    for (let s = 0; s < size / 2 ** r; s++) out.push({ round: r, slot: s, home: null, away: null, homeScore: null, awayScore: null });
  }
  return out;
}

export function roundName(round: number, rounds: number): string {
  const left = rounds - round;
  if (left === 0) return 'Final';
  if (left === 1) return 'Yarı final';
  if (left === 2) return 'Çeyrek final';
  return `${round}. tur`;
}

export type TableRow = { team: number; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number };

/** Lig puan tablosu: G 3, B 1; puan, averaj, atılan gol, sonra sıra. */
export function leagueTable(n: number, fixtures: Fixture[]): TableRow[] {
  const rows: TableRow[] = Array.from({ length: n }, (_, team) => ({ team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 }));
  for (const f of fixtures) {
    if (f.home === null || f.away === null || f.homeScore === null || f.awayScore === null) continue;
    const h = rows[f.home];
    const a = rows[f.away];
    h.played++; a.played++;
    h.gf += f.homeScore; h.ga += f.awayScore;
    a.gf += f.awayScore; a.ga += f.homeScore;
    if (f.homeScore > f.awayScore) { h.won++; a.lost++; h.points += 3; }
    else if (f.homeScore < f.awayScore) { a.won++; h.lost++; a.points += 3; }
    else { h.drawn++; a.drawn++; h.points++; a.points++; }
  }
  return rows.sort((x, y) => y.points - x.points || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.team - y.team);
}

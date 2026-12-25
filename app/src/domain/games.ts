import type { SeasonMatch, SeasonPlayer } from './season';

/** Kadro ligi: her üye ay başında gruptan 5 oyuncu seçer; seçtiklerinin o ayki maç puanları toplanır. */
export const SQUAD_SIZE = 5;

export const POINTS = { played: 1, win: 2, goal: 4, assist: 3, mvp: 5, highScore: 2 } as const;

export function fantasyPoints(pl: SeasonPlayer, won: boolean): number {
  return (
    POINTS.played +
    (won ? POINTS.win : 0) +
    pl.goals * POINTS.goal +
    pl.assists * POINTS.assist +
    (pl.mvp ? POINTS.mvp : 0) +
    (pl.score !== null && pl.score >= 8 ? POINTS.highScore : 0)
  );
}

/** Maçlardaki her oyuncunun toplam kadro puanı (`after` verilirse yalnızca o andan sonra başlayan maçlar). */
export function playerPoints(matches: SeasonMatch[], after?: string): Map<string, number> {
  const out = new Map<string, number>();
  const from = after ? new Date(after).getTime() : -Infinity;
  for (const m of matches) {
    if (new Date(m.startsAt).getTime() <= from) continue;
    for (const pl of m.players) {
      const won = pl.team === 'A' ? m.scoreA > m.scoreB : m.scoreB > m.scoreA;
      out.set(pl.userId, (out.get(pl.userId) ?? 0) + fantasyPoints(pl, won));
    }
  }
  return out;
}

export type SquadRow = { userId: string; points: number; best: { playerId: string; points: number } | null };

/** `since`: ay ortasında kadro kuranların kuruluş anı; öncesindeki maçlar sayılmaz. */
export function squadTable(matches: SeasonMatch[], squads: Record<string, string[]>, since: Record<string, string> = {}): SquadRow[] {
  const all = playerPoints(matches);
  return Object.entries(squads)
    .map(([userId, ids]) => {
      const pts = since[userId] ? playerPoints(matches, since[userId]) : all;
      let best: SquadRow['best'] = null;
      let points = 0;
      for (const id of ids) {
        const v = pts.get(id) ?? 0;
        points += v;
        if (!best || v > best.points) best = { playerId: id, points: v };
      }
      return { userId, points, best };
    })
    .sort((a, b) => b.points - a.points || a.userId.localeCompare(b.userId));
}

/** Kim daha iyi: oy verenin kendisi olmadan rastgele iki farklı üye. */
export function duelPair(members: string[], voter: string, rand: () => number = Math.random): [string, string] | null {
  const pool = members.filter((m) => m !== voter);
  if (pool.length < 2) return null;
  const i = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  const rest = pool.filter((_, k) => k !== i);
  const j = Math.min(rest.length - 1, Math.floor(rand() * rest.length));
  return [pool[i], rest[j]];
}

export type DuelRow = { userId: string; wins: number; losses: number; pct: number };

export function duelRanking(votes: { winner: string; loser: string }[]): DuelRow[] {
  const m = new Map<string, { wins: number; losses: number }>();
  const get = (id: string) => m.get(id) ?? (m.set(id, { wins: 0, losses: 0 }), m.get(id)!);
  for (const v of votes) {
    get(v.winner).wins++;
    get(v.loser).losses++;
  }
  return [...m.entries()]
    .map(([userId, r]) => ({ userId, ...r, pct: Math.round((r.wins / (r.wins + r.losses)) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.wins + b.losses - (a.wins + a.losses) || a.userId.localeCompare(b.userId));
}

/** Türkiye saatiyle ayın ilk günü, "YYYY-MM-01" (kadro ligi ayı). */
export function monthKey(monthStart: Date): string {
  return new Date(monthStart.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
}

/** Ayın ilk maçı başladıysa kurulmuş kadro kilitli. */
export function squadLocked(matchStarts: string[], monthStart: Date, now: Date = new Date()): boolean {
  return matchStarts.some((s) => {
    const t = new Date(s).getTime();
    return t >= monthStart.getTime() && t <= now.getTime();
  });
}

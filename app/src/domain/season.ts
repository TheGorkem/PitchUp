import type { TeamSide } from './types';

/** Bir sezon maçında oyuncunun satırı (yalnızca uygulamada hesabı olanlar). */
export type SeasonPlayer = {
  userId: string;
  name: string;
  team: TeamSide;
  goals: number;
  assists: number;
  /** Maç puanı; puanlanmadıysa null. */
  score: number | null;
  mvp: boolean;
  /** Kalede oynadı mı (dizilişte "gk" yeri). */
  gk: boolean;
};
export type SeasonMatch = { id: string; startsAt: string; scoreA: number; scoreB: number; players: SeasonPlayer[] };

export type Result = 'W' | 'D' | 'L';
export type Trend = 'up' | 'down' | 'flat';
export type SeasonRow = {
  userId: string;
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  goalDiff: number;
  goals: number;
  assists: number;
  mvps: number;
  avgScore: number | null;
  /** Son 5 maçın sonucu, eskiden yeniye. */
  form: Result[];
  trend: Trend;
};

export type Range = 'month' | 'quarter' | 'year' | 'all';

const DAY = 86_400_000;
const IST_OFFSET = 3 * 60 * 60 * 1000; // Türkiye UTC+3, yaz saati yok

const byDate = (a: SeasonMatch, b: SeasonMatch) => a.startsAt.localeCompare(b.startsAt);
const resultOf = (m: SeasonMatch, team: TeamSide): Result => {
  const own = team === 'A' ? m.scoreA : m.scoreB;
  const opp = team === 'A' ? m.scoreB : m.scoreA;
  return own > opp ? 'W' : own === opp ? 'D' : 'L';
};
const diffOf = (m: SeasonMatch, team: TeamSide) => (team === 'A' ? m.scoreA - m.scoreB : m.scoreB - m.scoreA);
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Aralığın başlangıcı (Türkiye saatiyle), "tümü" için null. */
export function rangeStart(range: Range, now: Date = new Date()): Date | null {
  if (range === 'all') return null;
  if (range === 'quarter') return new Date(now.getTime() - 90 * DAY);
  const local = new Date(now.getTime() + IST_OFFSET);
  const y = local.getUTCFullYear();
  const mo = range === 'month' ? local.getUTCMonth() : 0;
  return new Date(Date.UTC(y, mo, 1) - IST_OFFSET);
}

export const filterByRange = (matches: SeasonMatch[], start: Date | null) =>
  start ? matches.filter((m) => new Date(m.startsAt) >= start) : matches;

/** Son 3 maçın puan ortalaması, öncekilerin ortalamasından belirgin farklıysa ok. */
export function formTrend(scores: number[]): Trend {
  if (scores.length < 4) return 'flat';
  const recent = avg(scores.slice(-3))!;
  const before = avg(scores.slice(0, -3))!;
  if (recent - before >= 0.75) return 'up';
  if (before - recent >= 0.75) return 'down';
  return 'flat';
}

/** Puan tablosu: galibiyet 3, beraberlik 1. Puan, averaj, gol ve ada göre sıralı. */
export function seasonTable(matches: SeasonMatch[]): SeasonRow[] {
  const rows = new Map<string, SeasonRow & { scores: number[]; results: Result[] }>();
  for (const m of [...matches].sort(byDate)) {
    for (const p of m.players) {
      const r =
        rows.get(p.userId) ??
        { userId: p.userId, name: p.name, played: 0, won: 0, drawn: 0, lost: 0, points: 0, goalDiff: 0, goals: 0, assists: 0, mvps: 0, avgScore: null, form: [], trend: 'flat' as Trend, scores: [], results: [] };
      const res = resultOf(m, p.team);
      r.played += 1;
      if (res === 'W') (r.won += 1), (r.points += 3);
      else if (res === 'D') (r.drawn += 1), (r.points += 1);
      else r.lost += 1;
      r.goalDiff += diffOf(m, p.team);
      r.goals += p.goals;
      r.assists += p.assists;
      if (p.mvp) r.mvps += 1;
      if (p.score !== null) r.scores.push(Number(p.score));
      r.results.push(res);
      r.name = p.name;
      rows.set(p.userId, r);
    }
  }
  return [...rows.values()]
    .map(({ scores, results, ...r }) => ({ ...r, avgScore: avg(scores), form: results.slice(-5), trend: formTrend(scores) }))
    .sort((a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.goals - a.goals || a.name.localeCompare(b.name, 'tr'));
}

/** Gol ya da asist krallığı: ilk 5, eşitlikte daha az maç oynayan önde. */
export function leaders(table: SeasonRow[], key: 'goals' | 'assists', n = 5): SeasonRow[] {
  return table
    .filter((r) => r[key] > 0)
    .sort((a, b) => b[key] - a[key] || a.played - b.played || a.name.localeCompare(b.name, 'tr'))
    .slice(0, n);
}

export type WeekPlayer = { userId: string; name: string; score: number; gk: boolean };

/** Son maç haftasının (son maçtan geriye 6 gün) en iyileri: bir kaleci + en yüksek puanlılar. */
export function teamOfWeek(matches: SeasonMatch[], size = 5): { matchIds: string[]; players: WeekPlayer[] } {
  const sorted = [...matches].sort(byDate);
  const last = sorted.at(-1);
  if (!last) return { matchIds: [], players: [] };
  const from = new Date(last.startsAt).getTime() - 6 * DAY;
  const week = sorted.filter((m) => new Date(m.startsAt).getTime() >= from);
  const best = new Map<string, WeekPlayer>();
  for (const m of week) {
    for (const p of m.players) {
      if (p.score === null) continue;
      const prev = best.get(p.userId);
      if (!prev || Number(p.score) > prev.score) best.set(p.userId, { userId: p.userId, name: p.name, score: Number(p.score), gk: p.gk });
    }
  }
  const all = [...best.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr'));
  const keeper = all.find((p) => p.gk);
  const field = all.filter((p) => p !== keeper).slice(0, keeper ? size - 1 : size);
  return { matchIds: week.map((m) => m.id), players: keeper ? [keeper, ...field] : field };
}

export type BadgeKey = 'hatTrick' | 'topScorer' | 'topAssist' | 'ironMan' | 'mvpCollector' | 'winStreak';

/** Sezon rozetleri, oyuncu başına. */
export function seasonBadges(matches: SeasonMatch[]): Record<string, BadgeKey[]> {
  const table = seasonTable(matches);
  const out: Record<string, BadgeKey[]> = {};
  const add = (id: string, b: BadgeKey) => {
    out[id] = out[id] ?? [];
    if (!out[id].includes(b)) out[id].push(b);
  };
  const sorted = [...matches].sort(byDate);
  const streak = new Map<string, { cur: number; max: number }>();
  for (const m of sorted) {
    for (const p of m.players) {
      if (p.goals >= 3) add(p.userId, 'hatTrick');
      const s = streak.get(p.userId) ?? { cur: 0, max: 0 };
      s.cur = resultOf(m, p.team) === 'W' ? s.cur + 1 : 0;
      s.max = Math.max(s.max, s.cur);
      streak.set(p.userId, s);
    }
  }
  for (const [id, s] of streak) if (s.max >= 3) add(id, 'winStreak');
  const uniqueTop = (key: 'goals' | 'assists') => {
    const max = Math.max(0, ...table.map((r) => r[key]));
    const top = table.filter((r) => r[key] === max);
    return max > 0 && top.length === 1 ? top[0].userId : null;
  };
  const scorer = uniqueTop('goals');
  if (scorer) add(scorer, 'topScorer');
  const assister = uniqueTop('assists');
  if (assister) add(assister, 'topAssist');
  for (const r of table) {
    if (matches.length >= 3 && r.played === matches.length) add(r.userId, 'ironMan');
    if (r.mvps >= 2) add(r.userId, 'mvpCollector');
  }
  return out;
}

export type Pair = { a: string; b: string; aName: string; bName: string; played: number; won: number };

/** Aynı takımda en az 2 maç oynamış ikililer, kazanma oranına göre (ilk 3). */
export function bestPairs(matches: SeasonMatch[], n = 3): Pair[] {
  const pairs = new Map<string, Pair>();
  for (const m of matches) {
    for (const side of ['A', 'B'] as TeamSide[]) {
      const team = m.players.filter((p) => p.team === side).sort((x, y) => x.userId.localeCompare(y.userId));
      const won = resultOf(m, side) === 'W';
      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) {
          const key = `${team[i].userId}|${team[j].userId}`;
          const pr = pairs.get(key) ?? { a: team[i].userId, b: team[j].userId, aName: team[i].name, bName: team[j].name, played: 0, won: 0 };
          pr.played += 1;
          if (won) pr.won += 1;
          pairs.set(key, pr);
        }
      }
    }
  }
  const sorted = [...pairs.values()]
    .filter((p) => p.played >= 2 && p.won > 0)
    .sort((x, y) => y.won / y.played - x.won / x.played || y.played - x.played || x.aName.localeCompare(y.aName, 'tr'));
  // Her oyuncu en fazla bir ikilide görünür, liste tek kişiyle dolmasın.
  const used = new Set<string>();
  const out: Pair[] = [];
  for (const p of sorted) {
    if (out.length === n) break;
    if (used.has(p.a) || used.has(p.b)) continue;
    used.add(p.a);
    used.add(p.b);
    out.push(p);
  }
  return out;
}

export const BADGE_ORDER: BadgeKey[] = ['topScorer', 'topAssist', 'hatTrick', 'winStreak', 'mvpCollector', 'ironMan'];

/** Rozet başına kazananlar (sıralı), rozet listesini kısa tutmak için. */
export function badgeHolders(badges: Record<string, BadgeKey[]>): { badge: BadgeKey; userIds: string[] }[] {
  return BADGE_ORDER.map((badge) => ({ badge, userIds: Object.keys(badges).filter((id) => badges[id].includes(badge)) })).filter((x) => x.userIds.length);
}

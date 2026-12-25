// Maç önizlemesi: iki takımın kartlarından dakika dakika maç oynatır, çok kez tekrarlayıp ihtimal çıkarır.
// Sadece gösterim içindir; hiçbir şey kaydetmez.
import { overall, type CardValues } from './cards';

export type SimPlayer = { id: string; name: string; values: CardValues; isGk: boolean };
export type Side = 'A' | 'B';
export type SimEvent = { minute: number; side: Side; scorerId: string; scorer: string; assistId: string | null; assist: string | null };
export type Power = { attack: number; build: number; defense: number; stamina: number };

const CHANCE = 0.22;
const CONVERT = 0.35;
const FATIGUE_MINUTES = 20;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
const outfield = (ps: SimPlayer[]) => {
  const o = ps.filter((p) => !p.isGk);
  return o.length ? o : ps;
};

export function teamPower(players: SimPlayer[]): Power {
  if (players.length === 0) return { attack: 0, build: 0, defense: 0, stamina: 0 };
  const o = outfield(players);
  const gk = players.find((p) => p.isGk);
  const def = mean(o.map((p) => p.values.defending));
  return {
    attack: mean(o.map((p) => 0.5 * p.values.finishing + 0.3 * p.values.shooting + 0.2 * p.values.pace)),
    build: mean(o.map((p) => p.values.passing)),
    defense: gk && o !== players ? 0.8 * def + 0.2 * overall(gk.values) : def,
    stamina: mean(players.map((p) => p.values.stamina)),
  };
}

function pick<T>(items: T[], weight: (t: T) => number, rng: () => number): T | null {
  const total = items.reduce((s, t) => s + weight(t), 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const t of items) {
    r -= weight(t);
    if (r <= 0) return t;
  }
  return items[items.length - 1];
}

export function simulateMatch(a: SimPlayer[], b: SimPlayer[], minutes: number, rng: () => number) {
  const pw = { A: teamPower(a), B: teamPower(b) };
  const squad = { A: a, B: b };
  const avgBuild = (pw.A.build + pw.B.build) / 2;
  const score: [number, number] = [0, 0];
  const events: SimEvent[] = [];
  for (let m = 1; m <= minutes; m++) {
    const late = m > minutes - FATIGUE_MINUTES;
    for (const side of ['A', 'B'] as Side[]) {
      const me = pw[side];
      const opp = pw[side === 'A' ? 'B' : 'A'];
      if (me.attack <= 0 || avgBuild <= 0) continue;
      const tired = late ? 0.7 + 0.3 * (me.stamina / 99) : 1;
      const chance = Math.min(0.6, CHANCE * (me.build / avgBuild) * tired);
      if (rng() >= chance) continue;
      const atk = me.attack * tired;
      const convert = Math.min(0.9, CONVERT * 2 * (atk / (atk + opp.defense)));
      if (rng() >= convert) continue;
      const scorer = pick(squad[side], (p) => (p.isGk ? 0.1 : 1) * p.values.finishing ** 2, rng)!;
      const mates = squad[side].filter((p) => p.id !== scorer.id);
      const assist = mates.length && rng() < 0.7 ? pick(mates, (p) => p.values.passing ** 2, rng) : null;
      score[side === 'A' ? 0 : 1]++;
      events.push({ minute: m, side, scorerId: scorer.id, scorer: scorer.name, assistId: assist?.id ?? null, assist: assist?.name ?? null });
    }
  }
  return { score, events };
}

export type PlayerTally = { id: string; name: string; side: Side; goals: number; assists: number };

/** Bir maçın olaylarını dakikasız, oyuncu başı gol ve asist sayısına çevirir. */
export function tallyMatch(events: SimEvent[]): PlayerTally[] {
  const t = new Map<string, PlayerTally>();
  const get = (id: string, name: string, side: Side) => {
    const x = t.get(id) ?? { id, name, side, goals: 0, assists: 0 };
    t.set(id, x);
    return x;
  };
  for (const e of events) {
    get(e.scorerId, e.scorer, e.side).goals++;
    if (e.assistId) get(e.assistId, e.assist!, e.side).assists++;
  }
  return [...t.values()].sort((x, y) => y.goals - x.goals || y.assists - x.assists);
}

export type PlayerOutlook = PlayerTally & { scoreChance: number };

export function previewMatch(a: SimPlayer[], b: SimPlayer[], minutes: number, runs = 1000, seed = Date.now()) {
  const rng = mulberry32(seed);
  let wa = 0;
  let wb = 0;
  const scores = new Map<string, number>();
  const stats = new Map<string, { goals: number; assists: number; scored: number }>();
  for (const p of [...a, ...b]) stats.set(p.id, { goals: 0, assists: 0, scored: 0 });
  for (let i = 0; i < runs; i++) {
    const r = simulateMatch(a, b, minutes, rng);
    if (r.score[0] > r.score[1]) wa++;
    else if (r.score[1] > r.score[0]) wb++;
    const key = `${r.score[0]}-${r.score[1]}`;
    scores.set(key, (scores.get(key) ?? 0) + 1);
    const scoredNow = new Set<string>();
    for (const e of r.events) {
      stats.get(e.scorerId)!.goals++;
      scoredNow.add(e.scorerId);
      if (e.assistId) stats.get(e.assistId)!.assists++;
    }
    for (const id of scoredNow) stats.get(id)!.scored++;
  }
  const pA = Math.round((wa / runs) * 100);
  const pB = Math.round((wb / runs) * 100);
  const [likely] = [...scores.entries()].sort((x, y) => y[1] - x[1]);
  const round2 = (x: number) => Math.round(x * 100) / 100;
  const players: PlayerOutlook[] = [
    ...a.map((p) => ({ p, side: 'A' as Side })),
    ...b.map((p) => ({ p, side: 'B' as Side })),
  ]
    .map(({ p, side }) => {
      const s = stats.get(p.id)!;
      return { id: p.id, name: p.name, side, goals: round2(s.goals / runs), assists: round2(s.assists / runs), scoreChance: Math.round((s.scored / runs) * 100) };
    })
    .sort((x, y) => y.goals + y.assists - (x.goals + x.assists) || y.goals - x.goals);
  const top = [...players].sort((x, y) => y.goals - x.goals)[0];
  return {
    pA,
    pB,
    pDraw: 100 - pA - pB,
    likelyScore: (likely ? likely[0].split('-').map(Number) : [0, 0]) as [number, number],
    topScorer: top && top.goals > 0 ? { id: top.id, name: top.name, goals: top.goals } : null,
    players,
  };
}

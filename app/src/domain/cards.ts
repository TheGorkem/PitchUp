// Oyuncu kartı hesapları: genel puan, seviye ve performans kesintisi.
// Kural (spec 2026-12-23): son 30 gün, ondan önceki 90 günle kıyaslanır; performans artınca puan yükselmez.

export const ATTRS = ['pace', 'stamina', 'shooting', 'finishing', 'passing', 'defending'] as const;
export type Attr = (typeof ATTRS)[number];
export type CardValues = Record<Attr, number>;
export type Tier = 'bronze' | 'silver' | 'gold';

export type MatchLine = {
  date: Date;
  goals: number;
  assists: number;
  keyPasses: number;
  /** O maçtaki 1–10 maç puanı; puanlanmadıysa null. */
  rating: number | null;
};

export const DEFAULT_VALUE = 60;
export const defaultCard = (): CardValues =>
  Object.fromEntries(ATTRS.map((a) => [a, DEFAULT_VALUE])) as CardValues;

export const overall = (v: CardValues) => Math.round(ATTRS.reduce((s, a) => s + v[a], 0) / ATTRS.length);
export const tier = (o: number): Tier => (o >= 80 ? 'gold' : o >= 65 ? 'silver' : 'bronze');

const DAY = 86_400_000;
const RECENT_DAYS = 30;
const BASELINE_DAYS = 90;
const MIN_BASELINE_MATCHES = 3;
const FULL = 15;
const PARTIAL = 8;
const CAP = 15;
const PER_RATING_POINT = 5;

const zero = (): CardValues => Object.fromEntries(ATTRS.map((a) => [a, 0])) as CardValues;
const dec = (n: number) => n.toFixed(1).replace('.', ',');
const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
/** Normalin ne kadar altında: 0..1. Normal 0 ise 0. */
const dropRatio = (normal: number, recent: number) => (normal > 0 ? Math.max(0, Math.min(1, 1 - recent / normal)) : 0);

export function computeDrops(lines: MatchLine[], now: Date) {
  const raw = zero();
  const reasons: Partial<Record<Attr, string>> = {};
  const t = now.getTime();
  const age = (l: MatchLine) => (t - l.date.getTime()) / DAY;
  const recent = lines.filter((l) => age(l) >= 0 && age(l) < RECENT_DAYS);
  const baseline = lines.filter((l) => age(l) >= RECENT_DAYS && age(l) < RECENT_DAYS + BASELINE_DAYS);
  if (baseline.length < MIN_BASELINE_MATCHES) return { drops: raw, reasons };

  const add = (a: Attr, n: number, why: string) => {
    if (n <= 0) return;
    raw[a] += n;
    reasons[a] = reasons[a] ? `${reasons[a]} ${why}` : why;
  };

  // Maç sayısı (30 gün başına)
  const normalCount = baseline.length / (BASELINE_DAYS / RECENT_DAYS);
  const r = dropRatio(normalCount, recent.length);
  const countWhy = `Son 30 günde ${recent.length} maç (normalde ${dec(normalCount)}).`;
  add('pace', r * PARTIAL, countWhy);
  add('stamina', r * PARTIAL, countWhy);

  if (recent.length > 0) {
    const goals = (ls: MatchLine[]) => avg(ls.map((l) => l.goals));
    const g = dropRatio(goals(baseline), goals(recent));
    const goalWhy = `Son 30 günde maç başı gol ${dec(goals(baseline))}'dan ${dec(goals(recent))}'a indi.`;
    add('finishing', g * FULL, goalWhy);
    add('shooting', g * PARTIAL, goalWhy);
    add('stamina', g * PARTIAL, goalWhy);

    const creates = (ls: MatchLine[]) => avg(ls.map((l) => l.assists + l.keyPasses));
    const p = dropRatio(creates(baseline), creates(recent));
    add('passing', p * FULL, `Son 30 günde maç başı asist + kilit pas ${dec(creates(baseline))}'dan ${dec(creates(recent))}'a indi.`);

    const rated = (ls: MatchLine[]) => ls.filter((l) => l.rating !== null).map((l) => l.rating as number);
    const rb = rated(baseline);
    const rr = rated(recent);
    if (rb.length > 0 && rr.length > 0) {
      const diff = avg(rb) - avg(rr);
      add('defending', Math.min(CAP, Math.max(0, diff) * PER_RATING_POINT),
        `Son 30 günde maç puanı ortalaması ${dec(avg(rb))}'dan ${dec(avg(rr))}'a indi.`);
    }
  }

  const drops = zero();
  for (const a of ATTRS) drops[a] = Math.min(CAP, Math.round(raw[a]));
  for (const a of ATTRS) if (drops[a] === 0) delete reasons[a];
  return { drops, reasons };
}

export const effective = (base: CardValues, drops: CardValues): CardValues =>
  Object.fromEntries(ATTRS.map((a) => [a, Math.max(1, base[a] - drops[a])])) as CardValues;

/** Son maçın önceki maçlara göre çöküşü ya da yükselişi. Kart görünümünü etkiler; özellikleri, dengelemeyi ve simülasyonu etkilemez. */
export type FormSwing = { kind: 'crash' | 'rise'; last: number; usual: number; points: number };
const SWING_THRESHOLD = 1.5;
const SWING_MATCHES = 5;

/** Son puanlı maç (30 gün içinde) önceki en az 3, en çok 5 maçın ortalamasından belirgin farklıysa. */
export function formSwing(lines: MatchLine[], now: Date): FormSwing | null {
  const rated = lines.filter((l) => l.rating !== null && l.date <= now).sort((a, b) => b.date.getTime() - a.date.getTime());
  const [latest, ...rest] = rated;
  const before = rest.slice(0, SWING_MATCHES);
  if (!latest || before.length < 3 || (now.getTime() - latest.date.getTime()) / DAY >= RECENT_DAYS) return null;
  const last = latest.rating as number;
  const usual = avg(before.map((l) => l.rating as number));
  const diff = last - usual;
  if (Math.abs(diff) < SWING_THRESHOLD) return null;
  return { kind: diff < 0 ? 'crash' : 'rise', last, usual, points: Math.min(CAP, Math.round(Math.abs(diff) * PER_RATING_POINT)) };
}

/** Kartta görünen genel puan: çöküşte geçici düşer, yükselişte artmaz (karar 2026-12-23). */
export const shownOverall = (o: number, form: FormSwing | null | undefined) => (form?.kind === 'crash' ? Math.max(1, o - form.points) : o);

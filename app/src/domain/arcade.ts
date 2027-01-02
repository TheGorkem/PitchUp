/**
 * Çevrimdışı mini oyunların kuralları. Kale koordinatları: x −1 (sol direk) … 1 (sağ direk), y 0 (çizgi) … 1 (üst direk).
 */
export const GAME_IDS = ['penalty', 'freekick', 'save', 'juggle'] as const;
export type GameId = (typeof GAME_IDS)[number];
export const isGameId = (v: unknown): v is GameId => GAME_IDS.includes(v as GameId);

export type Point = { x: number; y: number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// --- Hak, seri ve puan ---

export const LIVES = 3;
export const BASE_POINTS = { penalty: 10, freekick: 15, save: 10 } as const;
export const STREAK_FROM = 3;
export const STREAK_BONUS = 5;

/** `level`: o ana kadarki başarılı atış/kurtarış sayısı; zorluğu belirler. */
export type Run = { score: number; lives: number; streak: number; level: number };
export const newRun = (): Run => ({ score: 0, lives: LIVES, streak: 0, level: 0 });
export const runOver = (r: Run) => r.lives <= 0;

/** `points` 0 ise kaçtı. Dönen `gained` ekranda gösterilen puandır. */
export function applyResult(r: Run, points: number): { run: Run; gained: number } {
  if (points <= 0) return { run: { ...r, lives: r.lives - 1, streak: 0 }, gained: 0 };
  const streak = r.streak + 1;
  const gained = points + (streak >= STREAK_FROM ? STREAK_BONUS : 0);
  return { run: { ...r, score: r.score + gained, streak, level: r.level + 1 }, gained };
}

// --- Saha ölçüleri (piksel) ---

export type Geo = { w: number; h: number; cx: number; goalW: number; goalH: number; goalTop: number; goalLine: number; ballY: number; ball: number };

export function stageGeo(w: number, h: number): Geo {
  const goalW = Math.min(w * 0.84, 440, h * 0.9);
  const goalH = goalW * 0.42;
  const goalTop = h * 0.16;
  const goalLine = goalTop + goalH;
  return { w, h, cx: w / 2, goalW, goalH, goalTop, goalLine, ballY: Math.min(h * 0.84, goalLine + goalW * 1.1), ball: goalW * 0.14 };
}

export const toGoal = (g: Geo, px: Point): Point => ({ x: (px.x - g.cx) / (g.goalW / 2), y: (g.goalLine - px.y) / g.goalH });

// --- Şut ---

/** `from`: topun başlangıç x'i; `curve`: yolun ortasındaki yana sapma; `lift`: ortadaki ek yükseklik. */
export type Shot = { from: number; target: Point; curve: number; lift: number; flight: number };

/** Topun t (0–1) anındaki yeri: kale düzleminde x, yerden yükseklik y. */
export function ballAt(s: Shot, t: number): Point {
  const arc = 4 * t * (1 - t);
  return { x: s.from + (s.target.x - s.from) * t + s.curve * arc, y: Math.max(0, s.target.y * t + s.lift * arc) };
}

/** Topun ekrandaki yeri; uzaklaştıkça küçülür. */
export function project(g: Geo, p: Point, t: number): Point & { scale: number } {
  return { x: g.cx + (p.x * g.goalW) / 2, y: g.ballY + (g.goalLine - g.ballY) * t - p.y * g.goalH, scale: 1 - 0.45 * Math.min(t, 1) };
}

export type SwipePoint = Point & { t: number };
const SWIPE_GAIN = 1.5;
const MIN_SWIPE = 30;

/** Parmak izinden şut. Yön ve uzunluk hedefi, iz kavisi falsoyu, hız topun süresini belirler. Kısa ya da aşağı hareket şut değildir. */
export function swipeToShot(points: SwipePoint[], g: Geo, from: number, lift: number): Shot | null {
  if (points.length < 2) return null;
  const a = points[0];
  const b = points[points.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (dy > -MIN_SWIPE) return null;
  const target = toGoal(g, { x: g.cx + (from * g.goalW) / 2 + dx * SWIPE_GAIN, y: g.ballY + dy * SWIPE_GAIN });
  let bow = 0;
  for (const p of points) {
    // Kirişe dik uzaklık: artı değer sağa kavis.
    const d = ((p.y - a.y) * dx - (p.x - a.x) * dy) / len;
    if (Math.abs(d) > Math.abs(bow)) bow = d;
  }
  const ratio = bow / len;
  const curve = Math.abs(ratio) < 0.03 ? 0 : clamp(ratio * 3, -0.9, 0.9);
  return { from, target: { x: target.x, y: Math.max(0, target.y) }, curve, lift, flight: clamp(360 + (b.t - a.t) * 0.7, 420, 900) };
}

// --- Kaleci ve baraj ---

export function keeperSway(ms: number, level: number): number {
  const amp = Math.min(0.3 + level * 0.02, 0.6);
  const period = Math.max(2600 - level * 80, 1300);
  return amp * Math.sin((2 * Math.PI * ms) / period);
}

/** Yavaş şutta kaleci daha uzağa yetişir. */
export const keeperReach = (level: number, flight: number) => Math.min(0.58 + level * 0.035, 1.7) * clamp(flight / 600, 0.8, 1.3);

const KEEPER_MID = 0.35;
const KEEPER_UP = 0.66;
const keeperSaves = (k: number, reach: number, p: Point) => ((p.x - k) / reach) ** 2 + ((p.y - KEEPER_MID) / KEEPER_UP) ** 2 < 1;

/** Kalecinin uçtuğu yer: kurtardıysa topun olduğu nokta, değilse yetişebildiği kadar. */
export function keeperDive(k: number, reach: number, target: Point, saved: boolean): Point {
  if (saved) return target;
  return { x: clamp(target.x, k - reach * 0.7, k + reach * 0.7), y: clamp(target.y, 0.1, 0.7) };
}

export type Wall = { x: number; half: number; height: number };
/** Barajın durduğu yer, topun yolunun ortası. */
export const WALL_AT = 0.5;
export const LIFT = { penalty: 0.1, freekick: 0.35 } as const;

export function freekickSetup(level: number, rand: () => number = Math.random): { from: number; wall: Wall } {
  const from = (rand() * 2 - 1) * 0.55;
  const wall = { x: from / 2 + (rand() * 2 - 1) * 0.15, half: Math.min(0.26 + level * 0.012, 0.42), height: Math.min(0.6 + level * 0.015, 0.78) };
  return { from, wall };
}

const BALL_R = 0.06;
export type Outcome = 'goal' | 'corner' | 'saved' | 'post' | 'out' | 'wall';

export function shotOutcome(s: Shot, keeper: number, reach: number, wall?: Wall | null): Outcome {
  if (wall) {
    const p = ballAt(s, WALL_AT);
    if (Math.abs(p.x - wall.x) < wall.half + BALL_R && p.y < wall.height) return 'wall';
  }
  const { x, y } = s.target;
  const ax = Math.abs(x);
  if (ax > 1 + BALL_R || y > 1 + BALL_R) return 'out';
  if (ax > 1 - BALL_R / 2 || y > 1 - BALL_R / 2) return 'post';
  if (keeperSaves(keeper, reach, s.target)) return 'saved';
  return ax > 0.6 && y > 0.6 ? 'corner' : 'goal';
}

export const shotPoints = (game: 'penalty' | 'freekick', o: Outcome) => (o === 'corner' ? BASE_POINTS[game] * 2 : o === 'goal' ? BASE_POINTS[game] : 0);

// --- Kurtarma ---

export function incomingShot(level: number, rand: () => number = Math.random): Shot {
  const bend = Math.min(0.1 + level * 0.03, 0.5);
  return {
    from: 0,
    target: { x: (rand() * 2 - 1) * 0.86, y: 0.08 + rand() * 0.78 },
    curve: (rand() * 2 - 1) * bend,
    lift: 0.1,
    flight: Math.max(1150 - level * 45, 440),
  };
}

export const gloveRadius = (level: number) => Math.max(0.3 - level * 0.006, 0.2);

/** Uzaklık kale genişliğinin yarısı cinsinden ölçülür; kale yüksekliği bunun 0,84'ü. */
export const gloveSaves = (glove: Point, ball: Point, r: number) => Math.hypot(glove.x - ball.x, (glove.y - ball.y) * 0.84) < r;

// --- Top sektirme ---

export type Juggle = { x: number; y: number; vx: number; vy: number; touches: number; started: boolean; over: boolean };

export const newJuggle = (w: number, h: number): Juggle => ({ x: w / 2, y: h * 0.45, vx: 0, vy: 0, touches: 0, started: false, over: false });
export const juggleRadius = (w: number, touches: number) => Math.min(w, 440) * Math.max(0.12 - touches * 0.0008, 0.075);

/** Düşen (ya da bekleyen) topa dokunuş onu yukarı atar; kenarına dokunursan ters yana gider. Iskalarsa durum aynı kalır. */
export function tapJuggle(s: Juggle, tap: Point, w: number, h: number): Juggle {
  const r = juggleRadius(w, s.touches);
  if (s.over || (s.started && s.vy <= 0) || Math.hypot(tap.x - s.x, tap.y - s.y) > r * 1.4) return s;
  return { ...s, started: true, touches: s.touches + 1, vy: -h * 1.1, vx: clamp((s.x - tap.x) / r, -1, 1) * w * 0.55 };
}

export function stepJuggle(s: Juggle, dt: number, w: number, h: number): Juggle {
  if (!s.started || s.over) return s;
  const r = juggleRadius(w, s.touches);
  const vy = s.vy + h * 1.5 * Math.min(1 + s.touches * 0.012, 2) * dt;
  let x = s.x + s.vx * dt;
  let vx = s.vx;
  if (x < r || x > w - r) {
    x = clamp(x, r, w - r);
    vx = -vx * 0.8;
  }
  const y = s.y + vy * dt;
  if (y >= h - r) return { ...s, x, y: h - r, vx: 0, vy: 0, over: true };
  return { ...s, x, y, vx, vy };
}

// --- Telefonda saklanan skorlar ---

/** Giriş yapmadan oynayanın skorları bu anahtarda durur. */
export const GUEST = 'guest';
export type Pending = { score: number; at: string };
export type GameRecord = { best: number; pending: Record<string, Pending> };
export type Scores = Record<string, Partial<Record<GameId, GameRecord>>>;

/** Haftanın pazartesisi, Türkiye saatiyle "YYYY-MM-DD" (sunucudaki hafta ile aynı). */
export function weekKey(at: Date): string {
  const d = new Date(at.getTime() + 3 * 3600_000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const withRecord = (s: Scores, owner: string, game: GameId, r: GameRecord): Scores => ({ ...s, [owner]: { ...s[owner], [game]: r } });
const mergePending = (p: Record<string, Pending>, week: string, v: Pending) => (p[week] && p[week].score >= v.score ? p : { ...p, [week]: v });

export const bestOf = (s: Scores, owner: string, game: GameId) => s[owner]?.[game]?.best ?? 0;

export function addScore(s: Scores, owner: string, game: GameId, score: number, now: Date = new Date()): Scores {
  if (score <= 0) return s;
  const old = s[owner]?.[game] ?? { best: 0, pending: {} };
  return withRecord(s, owner, game, { best: Math.max(old.best, score), pending: mergePending(old.pending, weekKey(now), { score, at: now.toISOString() }) });
}

/** Girişsiz oynanan skorlar giriş yapan hesaba geçer. */
export function claimGuest(s: Scores, owner: string): Scores {
  const guest = s[GUEST];
  if (!guest) return s;
  let out = { ...s };
  delete out[GUEST];
  for (const game of GAME_IDS) {
    const g = guest[game];
    if (!g) continue;
    const old = out[owner]?.[game] ?? { best: 0, pending: {} };
    let pending = old.pending;
    for (const [week, v] of Object.entries(g.pending)) pending = mergePending(pending, week, v);
    out = withRecord(out, owner, game, { best: Math.max(old.best, g.best), pending });
  }
  return out;
}

export function pendingOf(s: Scores, owner: string): { game: GameId; week: string; score: number; at: string }[] {
  return GAME_IDS.flatMap((game) => Object.entries(s[owner]?.[game]?.pending ?? {}).map(([week, v]) => ({ game, week, ...v })));
}

/** Gönderilen skoru bekleyenlerden çıkarır; o sırada daha iyisi yapıldıysa o bekler. */
export function markSynced(s: Scores, owner: string, game: GameId, week: string, score: number): Scores {
  const r = s[owner]?.[game];
  if (!r?.pending[week] || r.pending[week].score > score) return s;
  const pending = { ...r.pending };
  delete pending[week];
  return withRecord(s, owner, game, { ...r, pending });
}

// --- Sıralama ---

export type BoardRow = { userId: string; name: string; photoUrl: string | null; best: number };
export type RankedRow = BoardRow & { rank: number };

/** Sunucunun listesine henüz gönderilmemiş kendi skorumu ekler ve sıralar. Eşit skor aynı sırayı alır. */
export function rankBoard(rows: BoardRow[], me?: { userId: string; name: string; best: number }): RankedRow[] {
  let all = rows;
  if (me && me.best > 0) {
    const mine = rows.find((r) => r.userId === me.userId);
    if (!mine) all = [...rows, { ...me, photoUrl: null }];
    else if (me.best > mine.best) all = rows.map((r) => (r === mine ? { ...r, best: me.best } : r));
  }
  const sorted = [...all].sort((a, b) => b.best - a.best);
  return sorted.map((r) => ({ ...r, rank: sorted.findIndex((x) => x.best === r.best) + 1 }));
}

/** Telefondaki, sıralamaya eklenecek skorum: bu hafta bekleyen ya da rekorum. */
export function myLocalBest(s: Scores, owner: string, game: GameId, weekly: boolean, now: Date = new Date()): number {
  return weekly ? (s[owner]?.[game]?.pending[weekKey(now)]?.score ?? 0) : bestOf(s, owner, game);
}

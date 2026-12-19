// Puan hesabı: saf fonksiyonlar, Deno ve testlerde aynı kod çalışır.

export type Rating = { raterId: string; rateeId: string; score: number };
export type MatchScore = { score: number; raterCount: number };

export const MIN_RATERS = 4;
export const MIN_OWN_HISTORY = 5;
export const MIN_RATER_SD = 0.5;
export const BAYES_PRIOR = 3;
export const DEFAULT_GROUP = { mean: 6.5, sd: 1.5 };

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
};
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round2 = (x: number) => Math.round(x * 100) / 100;

/** Gruptaki tüm ham puanlardan ölçek. sd < 1 ise 1 alınır; puan yoksa varsayılan. */
export function groupScale(allScores: number[]): { mean: number; sd: number } {
  if (!allScores.length) return { ...DEFAULT_GROUP };
  return { mean: mean(allScores), sd: Math.max(sd(allScores), 1) };
}

/**
 * Bir maçın puanlarını puancı düzeltmesiyle oyuncu maç puanlarına çevirir.
 * - Bu maçta herkese aynı puanı veren puancının puanları atılır.
 * - Puancının ortalaması ve yayılımı (geçmişi 5'ten azsa grup yayılımı) grubun ölçeğine taşınır.
 * - En az MIN_RATERS farklı puancı kalmazsa maç oyuncu puanına sayılmaz.
 */
export function computeMatchScores(
  matchRatings: Rating[],
  raterHistory: Map<string, number[]>,
  group: { mean: number; sd: number },
): { scores: Map<string, MatchScore>; countsForRating: boolean } {
  const byRater = new Map<string, Rating[]>();
  for (const r of matchRatings) byRater.set(r.raterId, [...(byRater.get(r.raterId) ?? []), r]);

  const adjusted = new Map<string, number[]>();
  let validRaters = 0;
  for (const [rater, rs] of byRater) {
    if (new Set(rs.map((r) => r.score)).size <= 1) continue;
    validRaters++;
    const h = raterHistory.get(rater)?.length ? raterHistory.get(rater)! : rs.map((r) => r.score);
    const mu = mean(h);
    const sigma = h.length < MIN_OWN_HISTORY ? group.sd : Math.max(sd(h), MIN_RATER_SD);
    for (const r of rs) {
      const v = clamp(group.mean + ((r.score - mu) / sigma) * group.sd, 1, 10);
      adjusted.set(r.rateeId, [...(adjusted.get(r.rateeId) ?? []), v]);
    }
  }
  const scores = new Map<string, MatchScore>();
  for (const [ratee, vs] of adjusted) scores.set(ratee, { score: round2(mean(vs)), raterCount: vs.length });
  return { scores, countsForRating: validRaters >= MIN_RATERS };
}

export function bayesianPlayerRating(matchScores: number[], groupMean: number, prior = BAYES_PRIOR): number {
  return (prior * groupMean + matchScores.reduce((s, x) => s + x, 0)) / (prior + matchScores.length);
}

/**
 * Maçın oyuncusu: oy varsa en çok oyu alan (eşitlikte maç puanı yüksek olan, sonra id);
 * oy yoksa en yüksek maç puanı (eşitlikte daha çok puancı, sonra id).
 */
export function pickMvp(
  scores: Map<string, { score: number; raterCount?: number }>,
  votes: Record<string, number> = {},
): string | null {
  const voted = Object.entries(votes).filter(([, n]) => n > 0);
  if (voted.length) {
    const score = (id: string) => scores.get(id)?.score ?? -Infinity;
    voted.sort(([a, na], [b, nb]) => nb - na || score(b) - score(a) || (a < b ? -1 : 1));
    return voted[0][0];
  }
  let best: [string, { score: number; raterCount?: number }] | null = null;
  for (const e of scores) {
    if (
      !best ||
      e[1].score > best[1].score ||
      (e[1].score === best[1].score && (e[1].raterCount ?? 0) > (best[1].raterCount ?? 0)) ||
      (e[1].score === best[1].score && (e[1].raterCount ?? 0) === (best[1].raterCount ?? 0) && e[0] < best[0])
    ) {
      best = e;
    }
  }
  return best ? best[0] : null;
}

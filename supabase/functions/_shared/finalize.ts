import { computeMatchScores, groupScale, pickMvp, type Rating } from './rating.ts';

export type RatingInputs = {
  /** Bu maçın puanları: puancının kullanıcı id'si, puanlanan katılımcı id'si. */
  match: { rater: string; ratee: string; score: number }[];
  /** Gruptaki her puancının tüm ham puanları (bu maç dahil). */
  history: Record<string, number[]>;
  /** Gruptaki tüm ham puanlar. */
  all: number[];
  /** Maçın oyuncusu oyları: katılımcı id'si → oy sayısı. */
  mvp_votes?: Record<string, number>;
};

export interface FinalizeDb {
  autoEnd(): Promise<void>;
  dueMatches(): Promise<string[]>;
  ratingInputs(matchId: string): Promise<RatingInputs>;
  finalize(
    matchId: string,
    scores: { participant_id: string; score: number; rater_count: number }[],
    countsForRating: boolean,
    mvp: string | null,
  ): Promise<void>;
}

export async function finalizeMatch(db: FinalizeDb, matchId: string) {
  const inputs = await db.ratingInputs(matchId);
  const ratings: Rating[] = inputs.match.map((r) => ({ raterId: r.rater, rateeId: r.ratee, score: r.score }));
  const history = new Map(Object.entries(inputs.history));
  const { scores, countsForRating } = computeMatchScores(ratings, history, groupScale(inputs.all));
  const rows = [...scores].map(([participant_id, s]) => ({ participant_id, score: s.score, rater_count: s.raterCount }));
  // 4ten az puancı: puanlar puancıyı ele verebilir, hiç saklanmaz
  if (!countsForRating) return void (await db.finalize(matchId, [], false, null));
  await db.finalize(matchId, rows, true, pickMvp(scores, inputs.mvp_votes));
}

/** Süresi dolan canlı maçları bitirir, puanlama süresi dolan maçları kesinleştirir. */
export async function finalizeDueMatches(db: FinalizeDb): Promise<{ finalized: number; failed: string[] }> {
  await db.autoEnd();
  const failed: string[] = [];
  let finalized = 0;
  for (const id of await db.dueMatches()) {
    try {
      await finalizeMatch(db, id);
      finalized++;
    } catch (e) {
      console.error('finalize failed', id, e);
      failed.push(id);
    }
  }
  return { finalized, failed };
}

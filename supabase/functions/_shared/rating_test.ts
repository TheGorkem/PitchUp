import { assert, assertAlmostEquals, assertEquals } from 'jsr:@std/assert@1';
import { bayesianPlayerRating, computeMatchScores, pickMvp, type Rating } from './rating.ts';

const group = { mean: 6.5, sd: 1.5 };
const hist = (ratings: Rating[]) => {
  const m = new Map<string, number[]>();
  for (const r of ratings) m.set(r.raterId, [...(m.get(r.raterId) ?? []), r.score]);
  return m;
};

Deno.test('cömert ve cimri puancı aynı sıralamayı verince düzeltilmiş puanlar eşit', () => {
  const ratings: Rating[] = [
    { raterId: 'cimri', rateeId: 'p1', score: 5 },
    { raterId: 'cimri', rateeId: 'p2', score: 3 },
    { raterId: 'comert', rateeId: 'p1', score: 10 },
    { raterId: 'comert', rateeId: 'p2', score: 8 },
  ];
  const { scores } = computeMatchScores(ratings, hist(ratings), group);
  // p1 iki puancıdan da aynı düzeltilmiş puanı alır: ortalaması tek tek düzeltilmişlere eşit
  const only = (rater: string) =>
    computeMatchScores(ratings.filter((r) => r.raterId === rater), hist(ratings), group).scores.get('p1')!.score;
  assertAlmostEquals(only('cimri'), only('comert'), 0.01);
  assert(scores.get('p1')!.score > scores.get('p2')!.score);
});

Deno.test('herkese aynı puanı veren puancı atılır, NaN oluşmaz', () => {
  const ratings: Rating[] = [
    { raterId: 'r1', rateeId: 'p1', score: 7 },
    { raterId: 'r1', rateeId: 'p2', score: 7 },
    { raterId: 'r2', rateeId: 'p1', score: 8 },
    { raterId: 'r2', rateeId: 'p2', score: 5 },
  ];
  const { scores } = computeMatchScores(ratings, hist(ratings), group);
  assertEquals(scores.get('p1')!.raterCount, 1);
  for (const v of scores.values()) assert(Number.isFinite(v.score));
});

Deno.test('yalnız aynı puanı veren puancıların oyuncusu sonuçta yer almaz', () => {
  const ratings: Rating[] = [
    { raterId: 'r1', rateeId: 'p1', score: 7 },
    { raterId: 'r1', rateeId: 'p2', score: 7 },
  ];
  const { scores, countsForRating } = computeMatchScores(ratings, hist(ratings), group);
  assertEquals(scores.size, 0);
  assertEquals(countsForRating, false);
});

const varied = (raters: number): Rating[] =>
  Array.from({ length: raters }, (_, i) => [
    { raterId: `r${i}`, rateeId: 'p1', score: 8 },
    { raterId: `r${i}`, rateeId: 'p2', score: 5 },
  ]).flat();

Deno.test('3 puancılı maç oyuncu puanına sayılmaz, 4 puancılı sayılır', () => {
  assertEquals(computeMatchScores(varied(3), hist(varied(3)), group).countsForRating, false);
  assertEquals(computeMatchScores(varied(4), hist(varied(4)), group).countsForRating, true);
});

Deno.test('tüm çıktılar 1–10 aralığında', () => {
  const ratings: Rating[] = [
    { raterId: 'r1', rateeId: 'p1', score: 10 },
    { raterId: 'r1', rateeId: 'p2', score: 1 },
    { raterId: 'r1', rateeId: 'p3', score: 1 },
    { raterId: 'r1', rateeId: 'p4', score: 1 },
  ];
  const { scores } = computeMatchScores(ratings, hist(ratings), { mean: 6.5, sd: 3 });
  for (const v of scores.values()) assert(v.score >= 1 && v.score <= 10, String(v.score));
});

Deno.test('geçmişi 5 ve üzeri olan puancıda kendi yayılımı kullanılır', () => {
  const past = [6, 7, 8, 6, 7, 8, 6, 8];
  const h = new Map([['r1', past]]);
  const ratings: Rating[] = [
    { raterId: 'r1', rateeId: 'p1', score: 8 },
    { raterId: 'r1', rateeId: 'p2', score: 6 },
  ];
  const { scores } = computeMatchScores(ratings, h, group);
  // r1'in ortalaması 7: 8 ortalamanın üstünde, 6 altında
  assert(scores.get('p1')!.score > group.mean);
  assert(scores.get('p2')!.score < group.mean);
});

Deno.test('Bayes oyuncu puanı', () => {
  assertEquals(bayesianPlayerRating([], 6.5), 6.5);
  assertAlmostEquals(bayesianPlayerRating([9], 6.5), 7.13, 0.01);
});

Deno.test('MVP en yüksek puan; boşta null; eşitlikte puancı sayısı fazla olan', () => {
  assertEquals(pickMvp(new Map()), null);
  assertEquals(pickMvp(new Map([['a', { score: 7, raterCount: 5 }], ['b', { score: 8, raterCount: 4 }]])), 'b');
  assertEquals(pickMvp(new Map([['a', { score: 8, raterCount: 3 }], ['b', { score: 8, raterCount: 5 }]])), 'b');
});

Deno.test('maçın oyuncusu en çok oyu alandır, puan değil', () => {
  const scores = new Map([['pA', { score: 9 }], ['pB', { score: 6 }], ['pC', { score: 7 }]]);
  assertEquals(pickMvp(scores, { pB: 3, pA: 1 }), 'pB');
});

Deno.test('oy eşitliğinde maç puanı yüksek olan, oy yoksa en yüksek puan', () => {
  const scores = new Map([['pA', { score: 9 }], ['pB', { score: 6 }], ['pC', { score: 7 }]]);
  assertEquals(pickMvp(scores, { pB: 2, pC: 2 }), 'pC');
  assertEquals(pickMvp(scores, {}), 'pA');
  assertEquals(pickMvp(scores), 'pA');
});

Deno.test('puanı olmayana giden oylar da sayılır', () => {
  const scores = new Map([['pA', { score: 9 }]]);
  assertEquals(pickMvp(scores, { pZ: 4 }), 'pZ');
});

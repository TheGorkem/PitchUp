import { headlineFor, scorerLine, type ResultInput } from '@/domain/headline';

const base: ResultInput = { scoreA: 3, scoreB: 2, scorers: [], mvp: null, seed: 'm1' };

test('hat-trick yapan manşete çıkar', () => {
  const h = headlineFor({ ...base, scoreA: 5, scoreB: 2, scorers: [{ name: 'Mert', team: 'A', goals: 3, assists: 0 }] });
  expect(h.title).toMatch(/Mert/);
  expect(h.title).toMatch(/hat-trick|3 gol/i);
});

test('dört ve üstü farkta farka koşan takım', () => {
  expect(headlineFor({ ...base, scoreA: 1, scoreB: 6 }).title).toMatch(/Turuncular/);
  expect(headlineFor({ ...base, scoreA: 1, scoreB: 6 }).title).toMatch(/6–1|1–6/);
});

test('beraberlik ve golsüz beraberlik', () => {
  expect(headlineFor({ ...base, scoreA: 2, scoreB: 2 }).title).toMatch(/2–2/);
  expect(headlineFor({ ...base, scoreA: 0, scoreB: 0 }).title).toMatch(/0–0/);
});

test('tek farkla galibiyet kazananı söyler', () => {
  const t = headlineFor({ ...base, scoreA: 4, scoreB: 3 }).title;
  expect(t).toMatch(/Yeşiller/);
  expect(t).toMatch(/4–3/);
});

test('aynı maç için hep aynı manşet, alt satırda maçın oyuncusu', () => {
  const input = { ...base, mvp: { name: 'Can', team: 'B' as const } };
  expect(headlineFor(input)).toEqual(headlineFor(input));
  expect(headlineFor(input).subtitle).toMatch(/Can/);
});

test('golcü satırı gol sayısına göre sıralı', () => {
  expect(
    scorerLine([
      { name: 'Ali', team: 'A', goals: 1, assists: 2 },
      { name: 'Veli', team: 'A', goals: 2, assists: 0 },
      { name: 'Deniz', team: 'B', goals: 0, assists: 1 },
    ]),
  ).toBe('Veli 2, Ali 1');
});

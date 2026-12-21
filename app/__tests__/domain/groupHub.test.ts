import { initials, matchChip, nextMatch, scoreLine } from '@/domain/groupHub';

const NOW = Date.parse('2026-12-21T12:00:00Z');
const m = (over: Partial<Parameters<typeof matchChip>[0]> = {}) => ({
  id: 'm',
  status: 'planned',
  score_state: 'none',
  starts_at: '2026-12-28T15:00:00Z',
  score_confirmed_at: null,
  score_a: null,
  score_b: null,
  ...over,
});

describe('nextMatch', () => {
  test('henüz başlamamış ilk maçı seçer', () => {
    const started = m({ id: 'a', starts_at: '2026-12-21T10:00:00Z' });
    const next = m({ id: 'b', starts_at: '2026-12-28T15:00:00Z' });
    const later = m({ id: 'c', starts_at: '2027-01-04T15:00:00Z' });
    expect(nextMatch([started, next, later], NOW)?.id).toBe('b');
  });

  test('başlamamış maç yoksa null', () => {
    expect(nextMatch([m({ starts_at: '2026-12-21T10:00:00Z' })], NOW)).toBeNull();
    expect(nextMatch([], NOW)).toBeNull();
  });
});

describe('matchChip', () => {
  test('planlı maçta benim katılım durumum', () => {
    expect(matchChip(m(), { attendance: 'going', role: 'player' }, NOW)).toEqual({ label: 'Geliyorsun', tone: 'green' });
    expect(matchChip(m(), { attendance: 'waitlist', role: 'player' }, NOW)).toEqual({ label: 'Yedektesin', tone: 'orange' });
    expect(matchChip(m(), { attendance: 'not_going', role: 'player' }, NOW)).toEqual({ label: 'Gelmiyorsun', tone: 'gray' });
    expect(matchChip(m(), { attendance: 'going', role: 'spectator' }, NOW)).toEqual({ label: 'Seyircisin', tone: 'gray' });
    expect(matchChip(m(), null, NOW)).toEqual({ label: 'Yanıt bekliyor', tone: 'orange' });
  });

  test('maç bittikten sonraki adımlar', () => {
    const played = { starts_at: '2026-12-21T10:00:00Z' };
    expect(matchChip(m(played), null, NOW)).toEqual({ label: 'Skor bekleniyor', tone: 'gray' });
    expect(matchChip(m({ ...played, score_state: 'pending' }), null, NOW)).toEqual({ label: 'Skor onayı bekliyor', tone: 'orange' });
    const confirmed = { ...played, score_state: 'confirmed', score_confirmed_at: '2026-12-21T11:00:00Z' };
    expect(matchChip(m(confirmed), { attendance: 'going', role: 'player' }, NOW)).toEqual({ label: 'Puanla', tone: 'gold' });
    expect(matchChip(m(confirmed), { attendance: 'going', role: 'spectator' }, NOW)).toEqual({ label: 'Puanlama sürüyor', tone: 'gray' });
    expect(matchChip(m({ ...played, status: 'finalized' }), null, NOW)).toEqual({ label: 'Sonuçlar hazır', tone: 'green' });
  });
});

test('scoreLine skor girildiyse iki takımı yazar', () => {
  expect(scoreLine(m({ score_a: 5, score_b: 3 }))).toBe('Yeşiller 5 – 3 Turuncular');
  expect(scoreLine(m())).toBeNull();
});

test('initials ilk iki harf, büyük harf (Türkçe)', () => {
  expect(initials('emre')).toBe('EM');
  expect(initials('İsmail')).toBe('İS');
  expect(initials('')).toBe('?');
});

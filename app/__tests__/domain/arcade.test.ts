import {
  addScore, applyResult, ballAt, bestOf, claimGuest, freekickSetup, gloveSaves, GUEST, incomingShot, keeperReach, markSynced, myLocalBest, newJuggle, newRun,
  pendingOf, rankBoard, runOver, shotOutcome, shotPoints, stageGeo, stepJuggle, swipeToShot, tapJuggle, weekKey, type Shot,
} from '@/domain/arcade';

const geo = stageGeo(390, 700);
const shot = (x: number, y: number, o: Partial<Shot> = {}): Shot => ({ from: 0, target: { x, y }, curve: 0, lift: 0.1, flight: 600, ...o });
/** Hedefe giden düz parmak hareketi. */
const swipeTo = (x: number, y: number, ms = 150, bow = 0) => {
  const dx = (x * geo.goalW) / 2 / 1.5;
  const dy = (geo.goalLine - y * geo.goalH - geo.ballY) / 1.5;
  return [{ x: 200, y: 600, t: 0 }, { x: 200 + dx / 2 + bow, y: 600 + dy / 2, t: ms / 2 }, { x: 200 + dx, y: 600 + dy, t: ms }];
};

test('üç kaçırma oyunu bitirir; üçüncü başarıdan itibaren seri puanı gelir', () => {
  let r = newRun();
  const gains = [10, 10, 10, 0, 10].map((p) => {
    const x = applyResult(r, p);
    r = x.run;
    return x.gained;
  });
  expect(gains).toEqual([10, 10, 15, 0, 10]);
  expect(r).toEqual({ score: 45, lives: 2, streak: 1, level: 4 });
  r = applyResult(applyResult(r, 0).run, 0).run;
  expect(runOver(r)).toBe(true);
});

test('parmak hareketi hedefi ve falsoyu belirler; kısa ve aşağı hareket şut değildir', () => {
  const s = swipeToShot(swipeTo(0.5, 0.7), geo, 0, 0.1)!;
  expect(s.target.x).toBeCloseTo(0.5);
  expect(s.target.y).toBeCloseTo(0.7);
  expect(s.curve).toBe(0);
  expect(swipeToShot(swipeTo(0, 0.5, 150, 40), geo, 0, 0.1)!.curve).toBeGreaterThan(0);
  expect(swipeToShot(swipeTo(0, 0.5, 150, -40), geo, 0, 0.1)!.curve).toBeLessThan(0);
  expect(swipeToShot(swipeTo(0, 0.5, 600), geo, 0, 0.1)!.flight).toBeGreaterThan(s.flight);
  expect(swipeToShot([{ x: 0, y: 0, t: 0 }, { x: 5, y: -10, t: 50 }], geo, 0, 0.1)).toBeNull();
  expect(swipeToShot([{ x: 0, y: 0, t: 0 }, { x: 0, y: 200, t: 50 }], geo, 0, 0.1)).toBeNull();
});

test('şut sonucu: gol, üst köşe, kurtarış, direk, aut', () => {
  const r = keeperReach(0, 600);
  expect(shotOutcome(shot(0.8, 0.3), 0, r)).toBe('goal');
  expect(shotOutcome(shot(-0.8, 0.8), 0, r)).toBe('corner');
  expect(shotOutcome(shot(0.1, 0.3), 0, r)).toBe('saved');
  expect(shotOutcome(shot(1, 0.3), 0, r)).toBe('post');
  expect(shotOutcome(shot(0, 1.4), 0, r)).toBe('out');
  expect(shotPoints('freekick', 'corner')).toBe(30);
  expect(shotPoints('penalty', 'saved')).toBe(0);
});

test('baraj alçak düz topu keser; aşırtma ve falso geçer', () => {
  const wall = { x: 0, half: 0.26, height: 0.6 };
  const fk = (x: number, y: number, curve = 0) => shotOutcome(shot(x, y, { lift: 0.35, curve }), -0.9, 0.3, wall);
  expect(fk(0.1, 0.2)).toBe('wall');
  expect(fk(0.1, 0.7)).toBe('goal');
  expect(fk(0.1, 0.2, 0.5)).toBe('goal');
});

test('frikik her zorlukta geçilebilir: barajın üstü kalenin içinde kalır', () => {
  for (const level of [0, 10, 100]) {
    const { from, wall } = freekickSetup(level, () => 0.5);
    expect(ballAt({ ...shot(0, 0.93), from, lift: 0.35 }, 0.5).y).toBeGreaterThan(wall.height);
  }
});

test('gelen şut kalenin içinde biter ve zorlaştıkça hızlanır', () => {
  for (const v of [0, 0.5, 0.999]) {
    const s = incomingShot(5, () => v);
    expect(Math.abs(s.target.x)).toBeLessThan(0.95);
    expect(s.target.y).toBeLessThan(0.95);
  }
  expect(incomingShot(10).flight).toBeLessThan(incomingShot(0).flight);
  expect(gloveSaves({ x: 0.1, y: 0.5 }, { x: 0.2, y: 0.5 }, 0.3)).toBe(true);
  expect(gloveSaves({ x: -0.6, y: 0.5 }, { x: 0.2, y: 0.5 }, 0.3)).toBe(false);
});

test('top sektirme: dokununca yükselir, yükselirken tekrar sayılmaz, yere düşünce biter', () => {
  const [w, h] = [390, 700];
  let s = newJuggle(w, h);
  expect(stepJuggle(s, 0.016, w, h)).toBe(s);
  expect(tapJuggle(s, { x: 5, y: 5 }, w, h)).toBe(s);
  s = tapJuggle(s, { x: s.x - 10, y: s.y }, w, h);
  expect(s.touches).toBe(1);
  expect(s.vx).toBeGreaterThan(0);
  expect(tapJuggle(s, { x: s.x, y: s.y }, w, h)).toBe(s);
  for (let i = 0; i < 400 && !s.over; i++) {
    s = stepJuggle(s, 0.016, w, h);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(w);
  }
  expect(s.over).toBe(true);
});

test('hafta Türkiye saatiyle pazartesi başlar', () => {
  expect(weekKey(new Date('2027-01-03T20:59:00Z'))).toBe('2026-12-28');
  expect(weekKey(new Date('2027-01-03T21:00:00Z'))).toBe('2027-01-04');
});

const now = new Date('2027-01-02T10:00:00Z');
test('hafta başına en iyi skor bekler; gönderilince silinir, rekor kalır', () => {
  let s = addScore(addScore({}, 'u1', 'save', 40, now), 'u1', 'save', 25, now);
  expect(pendingOf(s, 'u1')).toEqual([{ game: 'save', week: '2026-12-28', score: 40, at: now.toISOString() }]);
  expect(myLocalBest(s, 'u1', 'save', true, now)).toBe(40);
  expect(addScore(s, 'u1', 'save', 0, now)).toBe(s);
  const better = addScore(s, 'u1', 'save', 60, now);
  expect(pendingOf(markSynced(better, 'u1', 'save', '2026-12-28', 40), 'u1')).toHaveLength(1);
  s = markSynced(s, 'u1', 'save', '2026-12-28', 40);
  expect(pendingOf(s, 'u1')).toEqual([]);
  expect(bestOf(s, 'u1', 'save')).toBe(40);
});

test('girişsiz skorlar hesaba geçer, hesabın daha iyi skoru korunur', () => {
  let s = addScore(addScore({}, GUEST, 'save', 30, now), GUEST, 'juggle', 9, now);
  s = claimGuest(addScore(s, 'u1', 'save', 50, now), 'u1');
  expect(s[GUEST]).toBeUndefined();
  expect(pendingOf(s, 'u1').map((p) => [p.game, p.score])).toEqual([['save', 50], ['juggle', 9]]);
  expect(claimGuest(s, 'u1')).toBe(s);
});

test('sıralama gönderilmemiş skorumu ekler, eşitlere aynı sırayı verir', () => {
  const rows = [{ userId: 'a', name: 'Ali', photoUrl: null, best: 50 }, { userId: 'b', name: 'Can', photoUrl: null, best: 20 }];
  const rank = (best: number, r = rows) => rankBoard(r, { userId: 'me', name: 'Sen', best }).map((x) => [x.userId, x.rank]);
  expect(rank(50)).toEqual([['a', 1], ['me', 1], ['b', 3]]);
  expect(rank(0)).toEqual([['a', 1], ['b', 2]]);
  expect(rankBoard([...rows, { userId: 'me', name: 'G', photoUrl: null, best: 70 }], { userId: 'me', name: 'Sen', best: 10 })[0].best).toBe(70);
});

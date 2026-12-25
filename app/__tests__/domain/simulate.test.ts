import { mulberry32, previewMatch, simulateMatch, tallyMatch, teamPower, type SimPlayer } from '@/domain/simulate';
import type { CardValues } from '@/domain/cards';

const vals = (n: number): CardValues => ({ pace: n, stamina: n, shooting: n, finishing: n, passing: n, defending: n });
const team = (prefix: string, n: number, size = 7): SimPlayer[] =>
  Array.from({ length: size }, (_, i) => ({ id: `${prefix}${i}`, name: `${prefix}${i}`, values: vals(n), isGk: i === 0 }));

describe('previewMatch', () => {
  it('yüzdeler toplamı 100', () => {
    const p = previewMatch(team('a', 70), team('b', 65), 60, 500, 1);
    expect(p.pA + p.pDraw + p.pB).toBe(100);
  });

  it('çok güçlü takım %80den fazla kazanır', () => {
    expect(previewMatch(team('a', 90), team('b', 40), 60, 500, 2).pA).toBeGreaterThan(80);
  });

  it('eşit takımlarda kazanma ihtimalleri %25–55 arası', () => {
    const p = previewMatch(team('a', 70), team('b', 70), 60, 1000, 3);
    expect(p.pA).toBeGreaterThan(25);
    expect(p.pA).toBeLessThan(55);
    expect(p.pB).toBeGreaterThan(25);
  });

  it('aynı tohum aynı sonucu verir', () => {
    expect(previewMatch(team('a', 70), team('b', 60), 60, 300, 7)).toEqual(previewMatch(team('a', 70), team('b', 60), 60, 300, 7));
  });

  it('boş takım çökmez, rakip kazanır', () => {
    const p = previewMatch(team('a', 70), [], 60, 200, 4);
    expect(p.pA + p.pDraw + p.pB).toBe(100);
    expect(p.pA).toBeGreaterThanOrEqual(p.pB);
  });

  it('en çok gol beklenen oyuncu bitiriciliği en yüksek olana yakın', () => {
    const a = team('a', 60);
    a[3] = { ...a[3], name: 'Golcü', values: { ...vals(60), finishing: 99, shooting: 95 } };
    expect(previewMatch(a, team('b', 60), 60, 1000, 5).topScorer?.name).toBe('Golcü');
  });
});

describe('simulateMatch', () => {
  it('halısaha skoru: 60 dakikada ortalama toplam gol 4–14 arası', () => {
    const rng = mulberry32(9);
    let total = 0;
    for (let i = 0; i < 300; i++) {
      const s = simulateMatch(team('a', 70), team('b', 70), 60, rng).score;
      total += s[0] + s[1];
    }
    expect(total / 300).toBeGreaterThan(4);
    expect(total / 300).toBeLessThan(14);
  });

  it('olaylar dakikaya göre sıralı ve skorla tutarlı', () => {
    const r = simulateMatch(team('a', 75), team('b', 65), 60, mulberry32(11));
    const minutes = r.events.map((e) => e.minute);
    expect(minutes).toEqual([...minutes].sort((x, y) => x - y));
    expect(r.events.filter((e) => e.side === 'A').length).toBe(r.score[0]);
    expect(r.events.filter((e) => e.side === 'B').length).toBe(r.score[1]);
  });
});

describe('teamPower', () => {
  it('kaleci savunmaya katkı verir', () => {
    const withGk = team('a', 60);
    withGk[0] = { ...withGk[0], values: { ...vals(60), defending: 60, pace: 99, stamina: 99, shooting: 99, finishing: 99, passing: 99 } };
    expect(teamPower(withGk).defense).toBeGreaterThan(teamPower(team('a', 60)).defense);
  });

  it('her oyuncu için ortalama gol, asist ve gol atma ihtimali verir', () => {
    const a = team('a', 60);
    a[3] = { ...a[3], name: 'Golcü', values: { ...vals(60), finishing: 99, shooting: 95 } };
    a[4] = { ...a[4], name: 'Pasör', values: { ...vals(60), passing: 99 } };
    const p = previewMatch(a, team('b', 60), 60, 1000, 5);
    expect(p.players).toHaveLength(14);
    const top = p.players[0];
    expect(top.name).toBe('Golcü');
    expect(top.side).toBe('A');
    expect(top.goals).toBeGreaterThan(0.5);
    expect(top.scoreChance).toBeGreaterThan(30);
    expect(top.scoreChance).toBeLessThanOrEqual(100);
    const passer = p.players.find((x) => x.name === 'Pasör')!;
    const others = p.players.filter((x) => x.side === 'A' && x.name !== 'Pasör');
    expect(passer.assists).toBeGreaterThan(Math.max(...others.map((x) => x.assists)));
  });

  it('oyuncular beklenen gol+asiste göre sıralı', () => {
    const p = previewMatch(team('a', 70), team('b', 60), 60, 300, 9);
    for (let i = 1; i < p.players.length; i++) {
      expect(p.players[i - 1].goals + p.players[i - 1].assists).toBeGreaterThanOrEqual(p.players[i].goals + p.players[i].assists);
    }
  });
});

describe('tallyMatch', () => {
  it('olayları dakikasız oyuncu başı gol ve asiste çevirir, gol sayısına göre sıralar', () => {
    const t = tallyMatch([
      { minute: 3, side: 'A', scorerId: 'k', scorer: 'Kerem', assistId: 'o', assist: 'Onur' },
      { minute: 9, side: 'B', scorerId: 'c', scorer: 'Cem', assistId: null, assist: null },
      { minute: 20, side: 'A', scorerId: 'k', scorer: 'Kerem', assistId: null, assist: null },
    ]);
    expect(t).toEqual([
      { id: 'k', name: 'Kerem', side: 'A', goals: 2, assists: 0 },
      { id: 'c', name: 'Cem', side: 'B', goals: 1, assists: 0 },
      { id: 'o', name: 'Onur', side: 'A', goals: 0, assists: 1 },
    ]);
  });
});

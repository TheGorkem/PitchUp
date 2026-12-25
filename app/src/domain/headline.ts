import type { TeamSide } from './types';

export type Scorer = { name: string; team: TeamSide; goals: number; assists: number };
export type ResultInput = {
  scoreA: number;
  scoreB: number;
  scorers: Scorer[];
  mvp: { name: string; team: TeamSide } | null;
  /** Aynı maçta hep aynı kalıbı seçmek için (maç id'si). */
  seed: string;
};

const TEAM: Record<TeamSide, string> = { A: 'Yeşiller', B: 'Turuncular' };

function pick<T>(options: T[], seed: string): T {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

/** "Veli 2, Ali 1": gol atanlar, çoktan aza. */
export function scorerLine(scorers: Scorer[]): string {
  return scorers
    .filter((s) => s.goals > 0)
    .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, 'tr'))
    .map((s) => `${s.name} ${s.goals}`)
    .join(', ');
}

/** Maç sonucundan gazete manşeti ve alt başlık. */
export function headlineFor(r: ResultInput): { title: string; subtitle: string } {
  const { scoreA: a, scoreB: b, seed } = r;
  const winner: TeamSide | null = a === b ? null : a > b ? 'A' : 'B';
  const big = `${Math.max(a, b)}–${Math.min(a, b)}`;
  const star = [...r.scorers].sort((x, y) => y.goals - x.goals)[0];

  let title: string;
  if (star && star.goals >= 3) {
    title = pick(
      [`${star.name} hat-trick'le sahneyi aldı`, `${star.name} ${star.goals} golle geceye damga vurdu`],
      seed,
    );
  } else if (winner && Math.abs(a - b) >= 4) {
    title = pick([`${TEAM[winner]} farka koştu: ${big}`, `${TEAM[winner]} rakibine nefes aldırmadı: ${big}`], seed);
  } else if (!winner && a === 0) {
    title = pick([`Kaleciler gecesi: 0–0`, `Ağlar sallanmadı: 0–0`], seed);
  } else if (!winner) {
    title = pick([`Kazanan çıkmadı: ${a}–${b}`, `Puanlar paylaşıldı: ${a}–${b}`], seed);
  } else if (Math.abs(a - b) === 1) {
    title = pick([`${TEAM[winner]} kıl payı güldü: ${big}`, `Nefes kesen maçta kazanan ${TEAM[winner]}: ${big}`], seed);
  } else {
    title = pick([`${TEAM[winner]} sahadan galip ayrıldı: ${big}`, `Gecenin kazananı ${TEAM[winner]}: ${big}`], seed);
  }

  const parts: string[] = [];
  if (r.mvp) parts.push(`Maçın oyuncusu ${r.mvp.name}`);
  const goals = scorerLine(r.scorers);
  if (goals) parts.push(`Goller: ${goals}`);
  return { title, subtitle: parts.join(' · ') };
}

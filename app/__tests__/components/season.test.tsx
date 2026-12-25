jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { render, screen } from '@testing-library/react-native';
import { BadgeList, SeasonTable, TeamOfWeek } from '@/components/Season';
import type { SeasonRow } from '@/domain/season';
import { tr } from '@/i18n/tr';

const row = (userId: string, points: number, extra: Partial<SeasonRow> = {}): SeasonRow => ({
  userId, name: userId, played: 3, won: 2, drawn: 1, lost: 0, points, goalDiff: 4, goals: 5, assists: 1, mvps: 1, avgScore: 7, form: ['W', 'D', 'W'], trend: 'up', ...extra,
});

test('puan tablosu sıra, puan, averaj, form ve form okunu gösterir', async () => {
  await render(<SeasonTable rows={[row('Ali', 7), row('Can', 4, { goalDiff: -2, trend: 'down' })]} />);
  expect(screen.getAllByTestId('season-row')).toHaveLength(2);
  expect(screen.getByText('7')).toBeTruthy();
  expect(screen.getByText('+4')).toBeTruthy();
  expect(screen.getByText('-2')).toBeTruthy();
  expect(screen.getByLabelText(tr.season.trend.up)).toBeTruthy();
  expect(screen.getByLabelText(tr.season.trend.down)).toBeTruthy();
  expect(screen.getAllByText(tr.season.result.W).length).toBeGreaterThan(0);
});

test('haftanın takımında kaleci işaretli, rozetler oyuncu adıyla', async () => {
  await render(<TeamOfWeek players={[{ userId: 'u1', name: 'Veli', score: 7.5, gk: true }, { userId: 'u2', name: 'Ali', score: 9, gk: false }]} />);
  expect(screen.getByText(tr.season.keeper)).toBeTruthy();
  expect(screen.getByText('7,5')).toBeTruthy();
  await render(<BadgeList badges={{ u2: ['hatTrick', 'topScorer'] }} names={{ u2: 'Ali' }} />);
  expect(screen.getByText(`⚽ ${tr.season.badge.hatTrick}`)).toBeTruthy();
});

import { render, screen } from '@testing-library/react-native';
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { ResultsView } from '@/components/MatchResults';
import { formatRating } from '@/api/stats';
import { tr } from '@/i18n/tr';
import { formatDateTime } from '@/lib/format';

test('formatRating: Türkçe ondalık, 3 maçtan azsa Yeni', () => {
  expect(formatRating(7.43, 5)).toBe('7,4');
  expect(formatRating(8, 2)).toBe('Yeni');
  expect(formatRating(null, 0)).toBe('Yeni');
  expect(formatRating(10, 3)).toBe('10,0');
});

test('kesinleşmemiş maçta puanlar gösterilmez, açıklanma saati yazar', async () => {
  await render(<ResultsView status="ended" endedAt="2026-12-18T19:00:00.000Z" rows={[]} />);
  expect(screen.getByText(tr.results.revealAt(formatDateTime('2026-12-19T19:00:00.000Z')))).toBeTruthy();
});

test('kesinleşmiş maçta puanlar sıralı ve tek MVP rozeti', async () => {
  await render(
    <ResultsView
      status="finalized"
      endedAt="2026-12-18T19:00:00.000Z"
      rows={[
        { id: 'a', name: 'Ali', score: 6.5, isMvp: false },
        { id: 'b', name: 'Berk', score: 8.25, isMvp: true },
      ]}
    />,
  );
  expect(screen.getAllByText(tr.results.mvp)).toHaveLength(1);
  const names = screen.getAllByTestId('result-name').map((n) => n.props.children);
  expect(names).toEqual(['Berk', 'Ali']);
  expect(screen.getByText('8,3')).toBeTruthy();
});

test('az puancılı kesinleşmiş maçta not düşülür', async () => {
  await render(<ResultsView status="finalized" endedAt="2026-12-18T19:00:00.000Z" rows={[]} />);
  expect(screen.getByText(tr.results.notEnough)).toBeTruthy();
});

test('maçın oyuncusu listenin üstünde öne çıkar, puanı olmasa da', async () => {
  await render(
    <ResultsView
      status="finalized"
      endedAt="2026-12-18T19:00:00.000Z"
      rows={[{ id: 'a', name: 'Ali', score: 6.5, isMvp: false }]}
      mvpName="Can"
    />,
  );
  expect(screen.getByText(tr.results.mvpOfMatch('Can'))).toBeTruthy();
});

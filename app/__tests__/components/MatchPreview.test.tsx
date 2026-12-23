import { fireEvent, render, screen } from '@testing-library/react-native';
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { MatchPreview } from '@/components/MatchPreview';
import type { SimPlayer } from '@/domain/simulate';
import { tr } from '@/i18n/tr';

const v = (n: number) => ({ pace: n, stamina: n, shooting: n, finishing: n, passing: n, defending: n });
const team = (p: string, n: number): SimPlayer[] =>
  Array.from({ length: 7 }, (_, i) => ({ id: p + i, name: `${p}${i}`, values: v(n), isGk: i === 0 }));

test('kazanma yüzdeleri toplamı 100 ve en olası skor görünür', async () => {
  await render(<MatchPreview a={team('a', 75)} b={team('b', 60)} minutes={60} seed={1} />);
  const pct = ['pct-A', 'pct-draw', 'pct-B'].map((id) => Number(String(screen.getByTestId(id).props.children).replace('%', '')));
  expect(pct.reduce((s, x) => s + x, 0)).toBe(100);
  expect(pct[0]).toBeGreaterThan(pct[2]);
  expect(screen.getByText(tr.preview.likely)).toBeTruthy();
});

test('Tekrar oynat yeni bir örnek maç çıkarır', async () => {
  await render(<MatchPreview a={team('a', 70)} b={team('b', 70)} minutes={60} seed={1} />);
  const before = screen.getByTestId('sample-score').props.children;
  let changed = false;
  for (let i = 0; i < 5 && !changed; i++) {
    await fireEvent.press(screen.getByText(tr.preview.replay));
    changed = screen.getByTestId('sample-score').props.children !== before;
  }
  expect(changed).toBe(true);
});

test('maç kesinleşmişse gerçek skor tahminin yanında', async () => {
  await render(<MatchPreview a={team('a', 70)} b={team('b', 70)} minutes={60} seed={2} actual={[3, 6]} />);
  expect(screen.getByText(/gerçek 3–6/)).toBeTruthy();
});

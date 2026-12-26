import { render, screen } from '@testing-library/react-native';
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

test('örnek maç bir kez gösterilir: yeniden çizilince aynı kalır, tekrar düğmesi yok', async () => {
  const [a, b] = [team('a', 70), team('b', 70)];
  const view = await render(<MatchPreview a={a} b={b} minutes={60} seed={1} />);
  const before = screen.getByTestId('sample-score').props.children;
  await view.rerender(<MatchPreview a={[...a]} b={[...b]} minutes={60} seed={1} />);
  expect(screen.getByTestId('sample-score').props.children).toBe(before);
  expect(screen.queryByText(/tekrar/i)).toBeNull();
});

test('maç kesinleşmişse gerçek skor tahminin yanında', async () => {
  await render(<MatchPreview a={team('a', 70)} b={team('b', 70)} minutes={60} seed={2} actual={[3, 6]} />);
  expect(screen.getByText(/gerçek 3–6/)).toBeTruthy();
});

test('oyuncu başı beklenen gol ve asist tablosu görünür, dakika yazmaz', async () => {
  const a = team('a', 60);
  a[3] = { ...a[3], name: 'Golcü', values: { ...v(60), finishing: 99, shooting: 95 } };
  await render(<MatchPreview a={a} b={team('b', 60)} minutes={60} seed={5} />);
  expect(screen.getByText(tr.preview.whoTitle)).toBeTruthy();
  const first = screen.getAllByTestId('outlook-row')[0];
  expect(screen.getAllByTestId('outlook-name')[0].props.children).toBe('Golcü');
  expect(first).toBeTruthy();
  expect(screen.queryByText(/\d+' /)).toBeNull();
});

test('örnek maçta oyuncu başı gol ve asist listelenir', async () => {
  await render(<MatchPreview a={team('a', 85)} b={team('b', 50)} minutes={60} seed={3} />);
  expect(screen.getAllByTestId('sample-line').length).toBeGreaterThan(0);
});

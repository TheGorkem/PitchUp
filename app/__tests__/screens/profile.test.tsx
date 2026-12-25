import { render, screen } from '@testing-library/react-native';
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { StatsCard, Leaderboard } from '@/components/Stats';
import { tr } from '@/i18n/tr';

test('profil kartı gol, asist, kilit pas, MVP ve son maçları gösterir', async () => {
  await render(
    <StatsCard stats={{ rating: 7.43, rated_matches: 5, matches: 6, goals: 9, assists: 4, key_passes: 3, mvps: 2, last5: [7.1, 8.2] }} />,
  );
  expect(screen.getByText('7,4')).toBeTruthy();
  expect(screen.getByText(`${tr.stats.goals}: 9`)).toBeTruthy();
  expect(screen.getByText(`${tr.stats.assists}: 4`)).toBeTruthy();
  expect(screen.getByText(`${tr.stats.keyPasses}: 3`)).toBeTruthy();
  expect(screen.getByText(`${tr.stats.mvps}: 2`)).toBeTruthy();
  expect(screen.getByText('7,1 · 8,2')).toBeTruthy();
});

test('sıralama puana göre azalan, Yeniler sonda', async () => {
  await render(
    <Leaderboard
      rows={[
        { userId: 'a', name: 'Ali', rating: 6.9, ratedMatches: 4 },
        { userId: 'y', name: 'Yeni Gelen', rating: 9.5, ratedMatches: 1 },
        { userId: 'b', name: 'Berk', rating: 7.8, ratedMatches: 3 },
      ]}
    />,
  );
  expect(screen.getAllByTestId('lb-name').map((n) => n.props.children)).toEqual(['Berk', 'Ali', 'Yeni Gelen']);
});

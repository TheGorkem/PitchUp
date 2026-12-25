import { render, screen } from '@testing-library/react-native';
import { Awards } from '@/components/Awards';
import { tr } from '@/i18n/tr';

test('her kategorinin kazananı ve oy sayısı, eşitlikte hepsi', async () => {
  await render(<Awards awards={[
    { category: 'mvp', nominee_participant_id: 'p1', votes: 4 },
    { category: 'balon', nominee_participant_id: 'p2', votes: 2 },
    { category: 'balon', nominee_participant_id: 'p3', votes: 2 },
    { category: 'ayaksiz', nominee_participant_id: 'p3', votes: 1 },
  ]} nameOf={(id) => ({ p1: 'Kerem', p2: 'Onur', p3: 'Cem' })[id ?? ''] ?? '?'} />);
  expect(screen.getByText(tr.awards.title)).toBeTruthy();
  expect(screen.getByText(tr.awards.cat.mvp)).toBeTruthy();
  expect(screen.getByText('Kerem')).toBeTruthy();
  expect(screen.getByText('Onur, Cem')).toBeTruthy();
  expect(screen.getByText(tr.awards.votes(2))).toBeTruthy();
  expect(screen.queryByText(tr.awards.cat.surpriz)).toBeNull();
});

test('ödül yoksa hiçbir şey çizmez', async () => {
  await render(<Awards awards={[]} nameOf={() => ''} />);
  expect(screen.queryByText(tr.awards.title)).toBeNull();
});

test('kurtarıcı Direk olabilir, rozetler ayrı listede', async () => {
  await render(<Awards awards={[
    { category: 'kurtarici', nominee_participant_id: null, votes: 3 },
    { category: 'oksijen', nominee_participant_id: 'p1', votes: 2 },
  ]} nameOf={(id) => (id === null ? tr.awards.post : 'Kerem')} />);
  expect(screen.getByText('Direk')).toBeTruthy();
  expect(screen.getByText(tr.badges.earned)).toBeTruthy();
  expect(screen.getByText(tr.badges.name.oksijen)).toBeTruthy();
});

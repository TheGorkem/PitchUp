import { fireEvent, render, screen } from '@testing-library/react-native';
import { DuelCard, DuelRankingList, SquadPicker, SquadTableView } from '@/components/Games';
import { tr } from '@/i18n/tr';

const players = [
  { id: 'a', name: 'Ali' }, { id: 'b', name: 'Veli' }, { id: 'c', name: 'Can' },
  { id: 'd', name: 'Mert' }, { id: 'e', name: 'Onur' }, { id: 'f', name: 'Arda' },
];

test('düello: oyuncuya dokununca kazanan o, kaybeden diğeri olur', async () => {
  const onVote = jest.fn();
  await render(<DuelCard a={players[0]} b={players[1]} onVote={onVote} onSkip={jest.fn()} />);
  await fireEvent.press(screen.getByLabelText(tr.games.pick('Veli')));
  expect(onVote).toHaveBeenCalledWith('b', 'a');
});

test('düello sıralaması kazanma oranını gösterir', async () => {
  await render(<DuelRankingList names={{ a: 'Ali', b: 'Veli' }} rows={[{ userId: 'a', wins: 3, losses: 1, pct: 75 }]} />);
  expect(screen.getByText('Ali')).toBeTruthy();
  expect(screen.getByText('%75')).toBeTruthy();
});

test('kadro seçici: en fazla 5 oyuncu, kaydet seçilenleri gönderir', async () => {
  const onSave = jest.fn();
  await render(<SquadPicker players={players} initial={[]} locked={false} onSave={onSave} />);
  for (const p of players) await fireEvent.press(screen.getByText(p.name));
  expect(screen.getByText(tr.games.squadCount(5))).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.games.saveSquad));
  expect(onSave).toHaveBeenCalledWith(['a', 'b', 'c', 'd', 'e']);
});

test('kadrosu olmayan kişi ay ortasında da kadro kurabilir', async () => {
  await render(<SquadPicker players={players} initial={[]} locked onSave={jest.fn()} />);
  await fireEvent.press(screen.getByText('Veli'));
  expect(screen.getByText(tr.games.squadCount(1))).toBeTruthy();
  expect(screen.getByText(tr.games.lateHint)).toBeTruthy();
});

test('kadro kilitliyse seçim değişmez ve kaydet görünmez', async () => {
  const onSave = jest.fn();
  await render(<SquadPicker players={players} initial={['a']} locked onSave={onSave} />);
  await fireEvent.press(screen.getByText('Veli'));
  expect(screen.getByText(tr.games.squadCount(1))).toBeTruthy();
  expect(screen.queryByText(tr.games.saveSquad)).toBeNull();
  expect(screen.getByText(tr.games.locked)).toBeTruthy();
});

test('kadro ligi tablosu puanları ve en iyi oyuncuyu gösterir', async () => {
  await render(<SquadTableView names={{ u1: 'Görkem', a: 'Ali' }} rows={[{ userId: 'u1', points: 24, best: { playerId: 'a', points: 21 } }]} />);
  expect(screen.getByText('Görkem')).toBeTruthy();
  expect(screen.getByText('24')).toBeTruthy();
  expect(screen.getByText(tr.games.best('Ali', 21))).toBeTruthy();
});

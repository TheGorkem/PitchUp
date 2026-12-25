import { fireEvent, render, screen } from '@testing-library/react-native';
import { Bracket, FixtureRow, LeagueTableView, TeamSplitter } from '@/components/Tournament';
import { tr } from '@/i18n/tr';

const names = ['Kartallar', 'Aslanlar', 'Kurtlar'];

test('lig tablosu sıralı takımları ve puanları gösterir', async () => {
  await render(<LeagueTableView names={names} fixtures={[{ round: 1, slot: 0, home: 1, away: 2, homeScore: 3, awayScore: 0 }]} />);
  expect(screen.getAllByTestId('league-row').map((r) => r.props.accessibilityLabel)).toEqual(['Aslanlar', 'Kartallar', 'Kurtlar']);
  expect(screen.getAllByTestId('league-points').map((n) => n.props.children)).toEqual([3, 0, 0]);
});

test('yönetici maç skorunu girer; elemede berabere ise kazananı seçmeden kaydedemez', async () => {
  const onSave = jest.fn();
  await render(<FixtureRow names={names} fixture={{ round: 1, slot: 0, home: 0, away: 1, homeScore: null, awayScore: null }} canEdit knockout onSave={onSave} />);
  await fireEvent.press(screen.getByText(tr.tournament.enterScore));
  await fireEvent.press(screen.getByLabelText(tr.tournament.plus('Kartallar')));
  await fireEvent.press(screen.getByLabelText(tr.tournament.plus('Aslanlar')));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByText(tr.tournament.pickWinner)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(tr.tournament.winner('Aslanlar')));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith(1, 1, 1);
});

test('eleme tablosu tur adlarını ve bay geçeni gösterir', async () => {
  await render(<Bracket names={names} fixtures={[
    { round: 1, slot: 0, home: 0, away: null, homeScore: null, awayScore: null, winner: 0 },
    { round: 1, slot: 1, home: 1, away: 2, homeScore: null, awayScore: null },
    { round: 2, slot: 0, home: 0, away: null, homeScore: null, awayScore: null },
  ]} canEdit={false} onSave={jest.fn()} />);
  expect(screen.getByText('Yarı final')).toBeTruthy();
  expect(screen.getByText('Final')).toBeTruthy();
  expect(screen.getByText(tr.tournament.bye)).toBeTruthy();
});

test('takım dağıtıcı: oyuncuya dokununca sıradaki takıma geçer', async () => {
  const onChange = jest.fn();
  await render(<TeamSplitter teamNames={['A', 'B']} players={[{ id: 'u1', name: 'Ali' }]} assign={{}} onChange={onChange} />);
  await fireEvent.press(screen.getByText('Ali'));
  expect(onChange).toHaveBeenCalledWith({ u1: 0 });
});

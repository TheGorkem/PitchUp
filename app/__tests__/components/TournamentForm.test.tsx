import { fireEvent, render, screen } from '@testing-library/react-native';
import { TournamentForm } from '@/components/TournamentForm';
import { tr } from '@/i18n/tr';

const players = [{ id: 'u1', name: 'Ali' }, { id: 'u2', name: 'Veli' }, { id: 'u3', name: 'Can' }];

test('ad boşsa kaydetmez', async () => {
  const onSubmit = jest.fn();
  await render(<TournamentForm players={players} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.tournament.create));
  expect(screen.getByText(tr.tournament.nameRequired)).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('varsayılan 4 takımlı lig; takım adları ve oyuncular gönderilir', async () => {
  const onSubmit = jest.fn();
  await render(<TournamentForm players={players} onSubmit={onSubmit} />);
  await fireEvent.changeText(screen.getByLabelText(tr.tournament.name), ' Kış Ligi ');
  await fireEvent.press(screen.getByLabelText(tr.tournament.fewerTeams));
  await fireEvent.changeText(screen.getByLabelText(tr.tournament.teamName(0)), 'Kartallar');
  await fireEvent.press(screen.getByText('Ali'));
  await fireEvent.press(screen.getByText(tr.tournament.create));
  expect(onSubmit).toHaveBeenCalledWith({
    name: 'Kış Ligi',
    format: 'league',
    teams: [{ name: 'Kartallar', members: ['u1'] }, { name: 'Takım 2', members: [] }, { name: 'Takım 3', members: [] }],
  });
});

test('eleme seçilebilir; rastgele dağıt herkesi bir takıma koyar', async () => {
  const onSubmit = jest.fn();
  await render(<TournamentForm players={players} onSubmit={onSubmit} />);
  await fireEvent.changeText(screen.getByLabelText(tr.tournament.name), 'Kupa');
  await fireEvent.press(screen.getByText(tr.tournament.format.knockout));
  await fireEvent.press(screen.getByText(tr.tournament.shuffle));
  await fireEvent.press(screen.getByText(tr.tournament.create));
  const arg = onSubmit.mock.calls[0][0];
  expect(arg.format).toBe('knockout');
  expect(arg.teams.flatMap((t: { members: string[] }) => t.members).sort()).toEqual(['u1', 'u2', 'u3']);
});

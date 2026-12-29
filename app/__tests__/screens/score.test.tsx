import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScoreEntry, type EntryPlayer } from '@/components/ScoreEntry';
import { tr } from '@/i18n/tr';

const players: EntryPlayer[] = [
  { id: 'a1', name: 'Ali', team: 'A' },
  { id: 'a2', name: 'Can', team: 'A' },
  { id: 'b1', name: 'Berk', team: 'B' },
];

test('gol girilince skor güncellenir, gönderince satırlar gider', async () => {
  const onSubmit = jest.fn();
  await render(<ScoreEntry players={players} onSubmit={onSubmit} />);
  expect(screen.getByLabelText('0 – 0')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(tr.score.plus('Ali', tr.score.goals)));
  await fireEvent.press(screen.getByLabelText(tr.score.plus('Ali', tr.score.goals)));
  await fireEvent.press(screen.getByLabelText(tr.score.plus('Can', tr.score.assists)));
  await fireEvent.press(screen.getByRole('tab', { name: tr.teams.teamName.B }));
  await fireEvent.press(screen.getByLabelText(tr.score.plus('Berk', tr.score.goals)));
  expect(screen.getByLabelText('2 – 1')).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.score.submit));
  expect(onSubmit).toHaveBeenCalledWith([
    { participant_id: 'a1', goals: 2, assists: 0, key_passes: 0 },
    { participant_id: 'a2', goals: 0, assists: 1, key_passes: 0 },
    { participant_id: 'b1', goals: 1, assists: 0, key_passes: 0 },
  ]);
});

test('asist golden fazlaysa uyarı çıkar ve gönderilemez', async () => {
  const onSubmit = jest.fn();
  await render(<ScoreEntry players={players} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByLabelText(tr.score.plus('Can', tr.score.assists)));
  expect(screen.getByText(tr.score.assistWarning(tr.teams.teamName.A))).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.score.submit));
  expect(onSubmit).not.toHaveBeenCalled();
});

test('kilit pas anahtarı kapatılınca kilit pas sütunu gizlenir', async () => {
  await render(<ScoreEntry players={players} onSubmit={jest.fn()} />);
  expect(screen.getByLabelText(tr.score.plus('Ali', tr.score.keyPasses))).toBeTruthy();
  expect(screen.getByRole('switch', { name: tr.score.keyPassToggle })).toBeChecked();
  await fireEvent.press(screen.getByText(tr.score.keyPassToggle));
  expect(screen.queryByLabelText(tr.score.plus('Ali', tr.score.keyPasses))).toBeNull();
  expect(screen.getByRole('switch', { name: tr.score.keyPassToggle })).not.toBeChecked();
});

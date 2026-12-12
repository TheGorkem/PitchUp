import { fireEvent, render, screen } from '@testing-library/react-native';
import { LiveScorer, type LivePlayer } from '@/components/LiveScorer';
import { tr } from '@/i18n/tr';

const players: LivePlayer[] = [
  { id: 'a1', name: 'Ali', team: 'A' },
  { id: 'a2', name: 'Can', team: 'A' },
  { id: 'a3', name: 'Mert', team: 'A' },
  { id: 'b1', name: 'Berk', team: 'B' },
];

const base = { players, goals: [], pendingCount: 0, minute: 12, onUndo: jest.fn() };

test('skor golleri sayar, silinmiş gol sayılmaz', async () => {
  await render(
    <LiveScorer
      {...base}
      editable={false}
      onGoal={jest.fn()}
      goals={[
        { id: '1', team: 'A', scorerId: 'a1' },
        { id: '2', team: 'A', scorerId: 'a2', deleted: true },
        { id: '3', team: 'B', scorerId: 'b1' },
      ]}
    />,
  );
  expect(screen.getByTestId('score').props.children.join('')).toBe('1 – 1');
});

test('+Gol → atan, asist, kilit pas seçilir ve kaydedilir', async () => {
  const onGoal = jest.fn();
  await render(<LiveScorer {...base} editable onGoal={onGoal} />);
  await fireEvent.press(screen.getByText(tr.live.goalFor('A')));
  await fireEvent.press(screen.getByLabelText(`${tr.live.scorer}: Ali`));
  await fireEvent.press(screen.getByLabelText(`${tr.live.assist}: Can`));
  await fireEvent.press(screen.getByLabelText(`${tr.live.keyPass}: Mert`));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onGoal).toHaveBeenCalledWith({ team: 'A', scorerId: 'a1', assistId: 'a2', keyPassId: 'a3', ownGoal: false, minute: 12 });
});

test('golü atan asist listesinde seçilemez', async () => {
  await render(<LiveScorer {...base} editable onGoal={jest.fn()} />);
  await fireEvent.press(screen.getByText(tr.live.goalFor('A')));
  await fireEvent.press(screen.getByLabelText(`${tr.live.scorer}: Ali`));
  expect(screen.queryByLabelText(`${tr.live.assist}: Ali`)).toBeNull();
});

test('kendi kalesine golde atan rakip takımdan seçilir ve asist yoktur', async () => {
  const onGoal = jest.fn();
  await render(<LiveScorer {...base} editable onGoal={onGoal} />);
  await fireEvent.press(screen.getByText(tr.live.goalFor('A')));
  await fireEvent.press(screen.getByText(tr.live.ownGoal));
  await fireEvent.press(screen.getByLabelText(`${tr.live.scorer}: Berk`));
  expect(screen.queryByLabelText(`${tr.live.assist}: Can`)).toBeNull();
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onGoal).toHaveBeenCalledWith({ team: 'A', scorerId: 'b1', assistId: undefined, keyPassId: undefined, ownGoal: true, minute: 12 });
});

test('atan seçilmeden kaydedilemez', async () => {
  const onGoal = jest.fn();
  await render(<LiveScorer {...base} editable onGoal={onGoal} />);
  await fireEvent.press(screen.getByText(tr.live.goalFor('B')));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onGoal).not.toHaveBeenCalled();
});

test('bekleyen kayıt sayısı görünür, salt okunurda gol butonu yok', async () => {
  await render(<LiveScorer {...base} pendingCount={2} editable={false} onGoal={jest.fn()} />);
  expect(screen.getByText(tr.live.pending(2))).toBeTruthy();
  expect(screen.queryByText(tr.live.goalFor('A'))).toBeNull();
});

import { fireEvent, render, screen } from '@testing-library/react-native';
import { GoalList } from '@/components/GoalList';
import { tr } from '@/i18n/tr';

const goals = [
  { id: 'g1', team: 'A' as const, minute: 5, scorer: 'Ali', assist: 'Can', keyPass: null, ownGoal: false, deleted: false },
  { id: 'g2', team: 'B' as const, minute: 20, scorer: 'Berk', assist: null, keyPass: null, ownGoal: false, deleted: false },
];

test('itiraz penceresinde oyuncu her gol için itiraz edebilir', async () => {
  const onDispute = jest.fn();
  await render(<GoalList goals={goals} disputes={[]} canDispute isScorekeeper={false} onDispute={onDispute} onResolve={jest.fn()} />);
  expect(screen.getByText(/Ali/)).toBeTruthy();
  await fireEvent.press(screen.getAllByText(tr.disputes.raise)[1]);
  expect(onDispute).toHaveBeenCalledWith('g2');
});

test('skoru tutan açık itirazı kapatabilir', async () => {
  const onResolve = jest.fn();
  await render(
    <GoalList
      goals={goals}
      disputes={[{ id: 'd1', goalId: 'g1', note: 'Golü Mert attı', status: 'open' }]}
      canDispute
      isScorekeeper
      onDispute={jest.fn()}
      onResolve={onResolve}
    />,
  );
  expect(screen.getByText('Golü Mert attı')).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.disputes.dismiss));
  expect(onResolve).toHaveBeenCalledWith('d1', 'dismissed');
});

test('pencere kapalıysa itiraz butonu yok', async () => {
  await render(<GoalList goals={goals} disputes={[]} canDispute={false} isScorekeeper={false} onDispute={jest.fn()} onResolve={jest.fn()} />);
  expect(screen.queryByText(tr.disputes.raise)).toBeNull();
});

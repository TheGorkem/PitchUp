import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScoreApproval } from '@/components/ScoreApproval';
import { tr } from '@/i18n/tr';

const base = {
  scoreA: 3,
  scoreB: 2,
  submitterName: 'Görkem',
  need: 3,
  rows: [
    { id: 'p2', name: 'Emre', decision: 'ok' as const, note: null },
    { id: 'p3', name: 'Can', decision: 'dispute' as const, note: 'Golü ben attım' },
    { id: 'p4', name: 'Berk', decision: null, note: null },
  ],
  confirmed: false,
};

test('onay sayısı, kimin ne dediği ve itiraz notu görünür', async () => {
  await render(<ScoreApproval {...base} />);
  expect(screen.getByText(tr.approve.progress(1, 3))).toBeTruthy();
  expect(screen.getByText(tr.approve.approved)).toBeTruthy();
  expect(screen.getByText(tr.approve.disputed)).toBeTruthy();
  expect(screen.getByText('Golü ben attım')).toBeTruthy();
  expect(screen.getByText(tr.approve.waiting)).toBeTruthy();
});

test('oyuncu skoru ve kendi istatistiğini onaylar', async () => {
  const onRespond = jest.fn();
  await render(<ScoreApproval {...base} myLine="1 gol, 0 asist" onRespond={onRespond} />);
  expect(screen.getByText(tr.approve.question('1 gol, 0 asist'))).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.approve.ok));
  expect(onRespond).toHaveBeenCalledWith(true, '');
});

test('itiraz için not yazılır', async () => {
  const onRespond = jest.fn();
  await render(<ScoreApproval {...base} myLine="1 gol, 0 asist" onRespond={onRespond} />);
  await fireEvent.press(screen.getByText(tr.approve.dispute));
  await fireEvent.changeText(screen.getByPlaceholderText(tr.approve.notePlaceholder), 'Asist benim');
  await fireEvent.press(screen.getByText(tr.approve.sendDispute));
  expect(onRespond).toHaveBeenCalledWith(false, 'Asist benim');
});

test('organizatör skoru düzenleyebilir; kesinleşince puanlamaya geçilir', async () => {
  const onEdit = jest.fn();
  const onRate = jest.fn();
  const { rerender } = await render(<ScoreApproval {...base} onEdit={onEdit} />);
  await fireEvent.press(screen.getByText(tr.approve.edit));
  expect(onEdit).toHaveBeenCalled();
  await rerender(<ScoreApproval {...base} confirmed onRate={onRate} />);
  expect(screen.getByText(tr.approve.confirmed)).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.approve.goRate));
  expect(onRate).toHaveBeenCalled();
});

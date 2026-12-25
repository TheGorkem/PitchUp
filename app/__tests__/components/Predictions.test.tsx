import { fireEvent, render, screen } from '@testing-library/react-native';
import { PredictionsCard } from '@/components/Predictions';
import type { PredictionSummary } from '@/api/predictions';
import { tr } from '@/i18n/tr';

const players = [
  { id: 'p1', name: 'Kerem', team: 'A' as const },
  { id: 'p2', name: 'Onur', team: 'B' as const },
];
const base: PredictionSummary = { open: true, mine: { goals: {}, forma: null }, voters: 0, crowd: null, forma_answer: null, leaderboard: null };

test('maç öncesi gol sayısı ve forma golü tahmini kaydedilir', async () => {
  const onSave = jest.fn();
  await render(<PredictionsCard summary={base} players={players} canManage={false} ended={false} onSave={onSave} onSetForma={jest.fn()} />);
  expect(screen.getByText(tr.predict.goalsQ)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(tr.predict.plus('Kerem')));
  await fireEvent.press(screen.getByLabelText(tr.predict.plus('Kerem')));
  await fireEvent.press(screen.getByLabelText(tr.predict.plus('Onur')));
  await fireEvent.press(screen.getByLabelText(tr.predict.minus('Onur')));
  await fireEvent.press(screen.getByLabelText(tr.predict.formaPick('Onur')));
  await fireEvent.press(screen.getByText(tr.predict.save));
  expect(onSave).toHaveBeenCalledWith({ p1: 2 }, 'p2');
});

test('önceki tahmin formda dolu gelir', async () => {
  await render(<PredictionsCard summary={{ ...base, mine: { goals: { p2: 3 }, forma: 'p1' } }} players={players} canManage={false} ended={false} onSave={jest.fn()} onSetForma={jest.fn()} />);
  expect(screen.getByTestId('pred-p2').props.children).toBe(3);
});

test('maç başlayınca kalabalığın tahmini ve benim tahminim görünür, form kapanır', async () => {
  const s: PredictionSummary = { ...base, open: false, voters: 3, mine: { goals: { p1: 2 }, forma: 'p1' }, crowd: { goals: { p1: 1.67 }, forma: { p1: 2, p2: 1 } } };
  await render(<PredictionsCard summary={s} players={players} canManage={false} ended={false} onSave={jest.fn()} onSetForma={jest.fn()} />);
  expect(screen.queryByText(tr.predict.save)).toBeNull();
  expect(screen.getByText(tr.predict.voters(3))).toBeTruthy();
  expect(screen.getByText(tr.predict.crowdGoals('Kerem', 1.67, 2))).toBeTruthy();
  expect(screen.getByText(tr.predict.formaVotes('Kerem', 2))).toBeTruthy();
});

test('maç bitince yönetici forma golünü atanı işaretler', async () => {
  const onSetForma = jest.fn();
  await render(<PredictionsCard summary={{ ...base, open: false, crowd: { goals: {}, forma: {} } }} players={players} canManage ended onSave={jest.fn()} onSetForma={onSetForma} />);
  await fireEvent.press(screen.getByLabelText(tr.predict.answerPick('Onur')));
  expect(onSetForma).toHaveBeenCalledWith('p2');
});

test('skor kesinleşince tahmin puan tablosu ve forma golü cevabı görünür', async () => {
  const s: PredictionSummary = { ...base, open: false, crowd: { goals: {}, forma: {} }, forma_answer: 'p2',
    leaderboard: [{ user_id: 'u1', name: 'Tolga', points: 4 }, { user_id: 'u2', name: 'Cem', points: 1 }] };
  await render(<PredictionsCard summary={s} players={players} canManage={false} ended onSave={jest.fn()} onSetForma={jest.fn()} />);
  expect(screen.getByText(tr.predict.answer('Onur'))).toBeTruthy();
  expect(screen.getByText(tr.predict.points(4))).toBeTruthy();
  expect(screen.getByText('Tolga')).toBeTruthy();
});

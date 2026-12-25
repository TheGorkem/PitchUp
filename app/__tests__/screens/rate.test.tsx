import { fireEvent, render, screen } from '@testing-library/react-native';
import { RatingForm } from '@/components/RatingForm';
import { tr } from '@/i18n/tr';

const ratees = [
  { id: 'p2', name: 'Can' },
  { id: 'p3', name: 'Berk' },
  { id: 'g1', name: 'Misafir Ahmet' },
];

test('listede yalnız verilen oyuncular var, her biri için 1–10 seçici', async () => {
  await render(<RatingForm ratees={ratees} onSubmit={jest.fn()} />);
  expect(screen.getAllByText('Can').length).toBeGreaterThan(0);
  expect(screen.getByLabelText('Can: 10')).toBeTruthy();
  expect(screen.getByLabelText('Can: 1')).toBeTruthy();
  expect(screen.queryByLabelText('Can: 11')).toBeNull();
});

test('atlanan oyuncular gönderilmez', async () => {
  const onSubmit = jest.fn();
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByLabelText('Can: 8'));
  await fireEvent.press(screen.getByLabelText('Misafir Ahmet: 6'));
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).toHaveBeenCalledWith([
    { ratee_participant_id: 'p2', score: 8 },
    { ratee_participant_id: 'g1', score: 6 },
  ], null, {});
});

test('hiç puan seçilmeden gönderilemez', async () => {
  const onSubmit = jest.fn();
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).not.toHaveBeenCalled();
});

test('gönderildikten sonra sonuçların ne zaman açıklanacağı yazar', async () => {
  await render(<RatingForm ratees={ratees} onSubmit={jest.fn()} submitted />);
  expect(screen.getByText(tr.rate.afterSubmit)).toBeTruthy();
});

test('maçın oyuncusu seçilip puanlarla birlikte gönderilir', async () => {
  const onSubmit = jest.fn();
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  expect(screen.getByText(tr.rate.mvpTitle)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Can: 8'));
  await fireEvent.press(screen.getByLabelText(tr.rate.mvpPick('Berk')));
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).toHaveBeenCalledWith([{ ratee_participant_id: 'p2', score: 8 }], 'p3', {});
});

test('sadece maçın oyuncusu seçilerek de gönderilebilir', async () => {
  const onSubmit = jest.fn();
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByLabelText(tr.rate.mvpPick('Misafir Ahmet')));
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).toHaveBeenCalledWith([], 'g1', {});
});

test('maç sonu eğlence oyları da gönderilir', async () => {
  const onSubmit = jest.fn();
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  expect(screen.getByText(tr.awards.cat.ayaksiz)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(tr.rate.funPick(tr.awards.cat.balon, 'Can')));
  await fireEvent.press(screen.getByLabelText(tr.rate.funPick(tr.awards.cat.ayaksiz, 'Berk')));
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).toHaveBeenCalledWith([], null, { balon: 'p2', ayaksiz: 'p3' });
});

test('önceki eğlence oyları seçili gelir', async () => {
  await render(<RatingForm ratees={ratees} onSubmit={jest.fn()} initialFun={{ surpriz: 'g1' }} />);
  expect(screen.getByLabelText(tr.rate.funPick(tr.awards.cat.surpriz, 'Misafir Ahmet')).props.accessibilityState).toEqual({ selected: true });
});

test('rozet: açılır, oyuncu seçilir, tekrar dokununca geri alınır; kurtarıcı Direk olabilir', async () => {
  const onSubmit = jest.fn();
  const oksijen = tr.badges.name.oksijen;
  await render(<RatingForm ratees={ratees} onSubmit={onSubmit} />);
  expect(screen.queryByLabelText(tr.badges.pick(oksijen, 'Can'))).toBeNull();
  await fireEvent.press(screen.getByLabelText(oksijen));
  await fireEvent.press(screen.getByLabelText(tr.badges.pick(oksijen, 'Can')));
  await fireEvent.press(screen.getByLabelText(tr.badges.name.direk));
  await fireEvent.press(screen.getByLabelText(tr.badges.pick(tr.badges.name.direk, 'Berk')));
  await fireEvent.press(screen.getByLabelText(tr.badges.name.direk));
  await fireEvent.press(screen.getByLabelText(tr.badges.pick(tr.badges.name.direk, 'Berk')));
  await fireEvent.press(screen.getByLabelText(tr.rate.funPick(tr.awards.cat.kurtarici, tr.awards.post)));
  expect(screen.queryByLabelText(tr.rate.funPick(tr.awards.cat.rezil, tr.awards.post))).toBeNull();
  await fireEvent.press(screen.getByText(tr.rate.submit));
  expect(onSubmit).toHaveBeenCalledWith([], null, { oksijen: 'p2', kurtarici: 'direk' });
});

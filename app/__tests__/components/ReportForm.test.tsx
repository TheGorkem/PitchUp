import { fireEvent, render, screen } from '@testing-library/react-native';
import { ReportForm } from '@/components/ReportForm';
import { tr } from '@/i18n/tr';

test('sebep seçilmeden gönderilemez; seçilince sebep ve not gider', async () => {
  const onSubmit = jest.fn();
  await render(<ReportForm name="Mert" onSubmit={onSubmit} onCancel={jest.fn()} />);
  expect(screen.getByText(tr.safety.reportTitle('Mert'))).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.safety.send));
  expect(onSubmit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(tr.safety.reasons.abuse));
  await fireEvent.changeText(screen.getByLabelText(tr.safety.noteLabel), 'Maçta küfretti');
  await fireEvent.press(screen.getByText(tr.safety.send));
  expect(onSubmit).toHaveBeenCalledWith({ reason: 'abuse', note: 'Maçta küfretti' });
});

test('beş sebep listelenir', async () => {
  await render(<ReportForm name="Mert" onSubmit={jest.fn()} onCancel={jest.fn()} />);
  for (const r of ['abuse', 'fake', 'inappropriate_photo', 'cheating', 'other'] as const) expect(screen.getByText(tr.safety.reasons[r])).toBeTruthy();
});

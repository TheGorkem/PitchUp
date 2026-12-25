import { fireEvent, render, screen } from '@testing-library/react-native';
import { ProfileForm } from '@/components/ProfileForm';
import { tr } from '@/i18n/tr';

test('lakap ve forma numarası kaydedilir, mevcut değerler dolu gelir', async () => {
  const onSave = jest.fn();
  await render(<ProfileForm initial={{ displayName: 'Ali', position: 'mid', nickname: 'Usta', shirtNumber: 8 }} onSave={onSave} />);
  expect(screen.getByLabelText(tr.profile.nicknameLabel).props.value).toBe('Usta');
  await fireEvent.changeText(screen.getByLabelText(tr.profile.numberLabel), '10');
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith({ displayName: 'Ali', position: 'mid', nickname: 'Usta', shirtNumber: 10 });
});

test('geçersiz forma numarası uyarı verir ve kaydetmez', async () => {
  const onSave = jest.fn();
  await render(<ProfileForm initial={{ displayName: 'Ali' }} onSave={onSave} />);
  await fireEvent.changeText(screen.getByLabelText(tr.profile.numberLabel), '120');
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(screen.getByText(tr.profile.numberRange)).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
});

test('boş lakap ve numara null olarak kaydedilir', async () => {
  const onSave = jest.fn();
  await render(<ProfileForm initial={{ displayName: 'Ali' }} onSave={onSave} />);
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith({ displayName: 'Ali', position: null, nickname: null, shirtNumber: null });
});

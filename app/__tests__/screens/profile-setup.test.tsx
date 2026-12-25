import { render, screen, fireEvent } from '@testing-library/react-native';
import { tr } from '@/i18n/tr';
import { ProfileForm } from '@/components/ProfileForm';

test('boş adla Kaydet basılınca hata görünür ve kayıt çağrılmaz', async () => {
  const onSave = jest.fn();
  await render(<ProfileForm onSave={onSave} />);
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(screen.getByText(tr.profile.nameRequired)).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
});

test('geçerli adla kayıt kırpılmış adla çağrılır', async () => {
  const onSave = jest.fn();
  await render(<ProfileForm onSave={onSave} />);
  await fireEvent.changeText(screen.getByLabelText(tr.profile.nameLabel), '  Emre ');
  await fireEvent.press(screen.getByText(tr.profile.positions.gk));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith({ displayName: 'Emre', position: 'gk', nickname: null, shirtNumber: null });
});

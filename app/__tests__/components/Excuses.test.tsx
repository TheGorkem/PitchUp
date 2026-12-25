import { fireEvent, render, screen } from '@testing-library/react-native';
import { BadgeCollection } from '@/components/Badges';
import { Excuses } from '@/components/Excuses';
import { tr } from '@/i18n/tr';

test('hazır bahane tek dokunuşla gider, kendi cümlesi de yazılır, geri alınır', async () => {
  const onSave = jest.fn();
  await render(<Excuses excuses={[{ id: 'p1', name: 'Ali', body: 'Hakem kör' }]} mine="Hakem kör" onSave={onSave} />);
  expect(screen.getByText('“Hakem kör”')).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.excuses.presets[0]));
  expect(onSave).toHaveBeenLastCalledWith(tr.excuses.presets[0]);
  await fireEvent.changeText(screen.getByLabelText(tr.excuses.placeholder), 'Kramponum yırtıktı');
  await fireEvent.press(screen.getByText(tr.excuses.save));
  expect(onSave).toHaveBeenLastCalledWith('Kramponum yırtıktı');
  await fireEvent.press(screen.getByText(tr.excuses.remove));
  expect(onSave).toHaveBeenLastCalledWith('');
});

test('oynamayan bahane yazamaz, sadece okur', async () => {
  await render(<Excuses excuses={[{ id: 'p1', name: 'Ali', body: 'Hakem kör' }]} mine={null} onSave={jest.fn()} />);
  expect(screen.queryByText(tr.excuses.save)).toBeNull();
});

test('koleksiyon kazanılan rozetleri sayısıyla gösterir', async () => {
  await render(<BadgeCollection counts={{ oksijen: 2, direk: 1 }} />);
  expect(screen.getAllByTestId('badge-won')).toHaveLength(2);
  expect(screen.getByText(tr.badges.times(2))).toBeTruthy();
  expect(screen.getByText(tr.badges.collected(2, 14))).toBeTruthy();
});

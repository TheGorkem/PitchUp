import { render, screen, fireEvent } from '@testing-library/react-native';
import { Text } from 'react-native';
import { FadeInItem, PillSwitch, ProgressBar } from '@/components/Night';

test('PillSwitch seçimi değiştirir ve seçili olanı işaretler', async () => {
  const onChange = jest.fn();
  await render(
    <PillSwitch value="a" onChange={onChange} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />,
  );
  expect(screen.getByRole('button', { name: 'A' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByText('B'));
  expect(onChange).toHaveBeenCalledWith('b');
});

test('FadeInItem içeriğini gösterir', async () => {
  await render(
    <FadeInItem index={2}>
      <Text>merhaba</Text>
    </FadeInItem>,
  );
  expect(screen.getByText('merhaba')).toBeTruthy();
});

test('ProgressBar oranı 0–1 arasına sıkıştırır', async () => {
  await render(<ProgressBar value={1.7} testID="bar" />);
  expect(screen.getByTestId('bar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
});

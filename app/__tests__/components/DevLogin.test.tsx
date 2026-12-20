import { render, screen, fireEvent } from '@testing-library/react-native';
import { DevLogin, DEV_ACCOUNTS, devLoginEnabled } from '@/components/DevLogin';

test('test hesabına basınca o hesabın e-postasıyla giriş istenir', async () => {
  const onPick = jest.fn();
  await render(<DevLogin onPick={onPick} />);
  await fireEvent.press(screen.getByText(DEV_ACCOUNTS[1].label));
  expect(onPick).toHaveBeenCalledWith(DEV_ACCOUNTS[1].email);
});

test('organizatör ve en az 13 oyuncu hesabı listelenir', () => {
  expect(DEV_ACCOUNTS.length).toBeGreaterThanOrEqual(14);
  expect(DEV_ACCOUNTS[0].email).toBe('test1@halisaha.test');
});

test('test girişi sadece bayrak 1 iken açılır', () => {
  expect(devLoginEnabled(undefined)).toBe(false);
  expect(devLoginEnabled('0')).toBe(false);
  expect(devLoginEnabled('1')).toBe(true);
});

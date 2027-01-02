import { screen } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { renderWithClient } from '../../test-utils/render';

const mockFetch = jest.fn();
jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return { Redirect: ({ href }: { href: string }) => <Text>{href}</Text> };
});
jest.mock('@/hooks/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }) }));
jest.mock('@/api/profile', () => ({ fetchMyProfile: () => mockFetch() }));
import Index from '@/app/index';

afterEach(() => onlineManager.setOnline(true));

test('bağlantı yok ve profil kayıtlı değilse oyunlar açılır', async () => {
  onlineManager.setOnline(false);
  await renderWithClient(<Index />);
  expect(screen.getByText('/play')).toBeTruthy();
});

test('profil alınamazsa kullanıcı yeni hesap sanılmaz', async () => {
  mockFetch.mockRejectedValue(new Error('Network request failed'));
  await renderWithClient(<Index />);
  expect(await screen.findByText('/play')).toBeTruthy();
});

test('profili olmayan yeni hesap kuruluma gider', async () => {
  mockFetch.mockResolvedValue(null);
  await renderWithClient(<Index />);
  expect(await screen.findByText('/profile-setup')).toBeTruthy();
});

import { waitFor } from '@testing-library/react-native';
import { renderWithClient } from '../../test-utils/render';
import { router } from 'expo-router';
import JoinScreen from '@/app/join/[code]';
import { joinGroup } from '@/api/groups';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@/api/groups', () => ({ ...jest.requireActual('@/api/groups'), joinGroup: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: () => ({ code: 'AB12CD34' }),
  Stack: { Screen: () => null },
}));

test('katılım başarılıysa grup sayfasına yönlendirir', async () => {
  (joinGroup as jest.Mock).mockResolvedValueOnce({ id: 'g1', name: 'Cuma' });
  await renderWithClient(<JoinScreen />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/groups/g1'));
  expect((joinGroup as jest.Mock).mock.calls[0][0]).toBe('AB12CD34');
});

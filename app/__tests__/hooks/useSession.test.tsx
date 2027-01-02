import { renderHook, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthRetryableFetchError } from '@supabase/supabase-js';

const mockGet = jest.fn();
let mockEmit: (e: string, s: unknown) => void = () => {};
jest.mock('@/lib/supabase', () => ({
  AUTH_STORAGE_KEY: 'sb-x-auth-token',
  supabase: {
    auth: {
      getSession: () => mockGet(),
      onAuthStateChange: (cb: typeof mockEmit) => {
        mockEmit = cb;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
  },
}));
import { useSession } from '@/hooks/useSession';

const session = { access_token: 'eski', user: { id: 'u1' } };
beforeEach(() => AsyncStorage.setItem('sb-x-auth-token', JSON.stringify(session)));

test('internet yokken süresi dolmuş oturum giriş ekranına düşürmez', async () => {
  mockGet.mockResolvedValue({ data: { session: null }, error: new AuthRetryableFetchError('Network request failed', 0) });
  const { result } = await renderHook(() => useSession());
  await act(async () => mockEmit('INITIAL_SESSION', null));
  await waitFor(() => expect(result.current).toEqual({ session, loading: false }));
});

test('yenileme uzun sürerse telefondaki oturumla açılır, sunucu reddederse çıkış yapılır', async () => {
  mockGet.mockReturnValue(new Promise(() => {}));
  const { result } = await renderHook(() => useSession());
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current).toEqual({ session, loading: false }), { timeout: 3000 });
  await act(async () => mockEmit('SIGNED_OUT', null));
  expect(result.current.session).toBeNull();
});

test('oturum gerçekten yoksa boş döner', async () => {
  mockGet.mockResolvedValue({ data: { session: null }, error: null });
  const { result } = await renderHook(() => useSession());
  await waitFor(() => expect(result.current).toEqual({ session: null, loading: false }));
});

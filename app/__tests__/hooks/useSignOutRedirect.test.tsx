import { renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { replace: (...a: unknown[]) => mockReplace(...a) } }));
const mockRemoveClient = jest.fn();
jest.mock('@/lib/offline', () => ({ persister: { removeClient: () => mockRemoveClient() } }));
import { useSignOutRedirect } from '@/hooks/useSignOutRedirect';

const session = { user: { id: 'u1' } } as never;

async function setup(initial: object | null) {
  const qc = new QueryClient();
  qc.setQueryData(['my-stats'], [{ group_id: 'g1' }]);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  const hook = await renderHook(({ s }: { s: object | null }) => useSignOutRedirect(s as never), { wrapper, initialProps: { s: initial } });
  return { qc, hook };
}

beforeEach(() => {
  mockReplace.mockClear();
  mockRemoveClient.mockClear();
});

// "Çıkış yap"a basınca oturum kapanıyor ama kullanıcı Profil ekranında kalıyordu,
// önceki kullanıcının verisi de önbellekte duruyordu.
test('oturum kapanınca giriş ekranına döner ve önbelleği temizler', async () => {
  const { qc, hook } = await setup(session);
  await hook.rerender({ s: null });
  expect(mockReplace).toHaveBeenCalledWith('/sign-in');
  expect(qc.getQueryData(['my-stats'])).toBeUndefined();
  // Çevrimdışı için telefona kaydedilen kopya da silinir; sonraki kullanıcı görmez.
  expect(mockRemoveClient).toHaveBeenCalled();
});

test('uygulama oturumsuz açılınca yönlendirmez (açılış ekranı halleder)', async () => {
  const { hook } = await setup(null);
  await hook.rerender({ s: null });
  expect(mockReplace).not.toHaveBeenCalled();
});

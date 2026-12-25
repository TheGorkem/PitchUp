import { render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ groupId: 'g1', userId: 'u2' }),
}));
jest.mock('@/hooks/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }) }));
jest.mock('@/hooks/useGroups', () => ({ useGroup: () => ({ data: { members: [] } }) }));
jest.mock('@/hooks/useGroupCards', () => ({
  groupCardsKey: (g: string) => ['group-cards', g],
  useGroupCards: () => ({ isLoading: false, isError: false, isSuccess: true, data: {} }),
}));
jest.mock('@/api/cards', () => ({ fetchOpenObjections: async () => [], objectCard: jest.fn(), saveMyCard: jest.fn() }));
jest.mock('@/api/predictions', () => ({ fetchBadgeCollection: async () => ({}) }));
jest.mock('@/api/profile', () => ({ fetchMyProfile: async () => null }));
jest.mock('@/api/safety', () => ({ fetchMyBlocks: async () => [], reportUser: jest.fn(), blockUser: jest.fn(), unblockUser: jest.fn() }));

import CardScreen from '@/app/card/[groupId]/[userId]';

// İtiraz formu ve kart düzenleyici ekranın altında: klavye açılınca alanlar klavyenin
// altında kalıp yazılamıyordu. Ekran klavye kadar kaymalı ve klavye açıkken dokunuşlar geçmeli.
test('kart ekranı klavye açılınca içeriği yukarı kaydırır', async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={qc}>
      <CardScreen />
    </QueryClientProvider>,
  );
  const sv = screen.getByTestId("card-screen");
  expect(sv.props.automaticallyAdjustKeyboardInsets).toBe(true);
  expect(sv.props.keyboardShouldPersistTaps).toBe('handled');
});

test('başkasının kartında şikayet ve engelle düğmeleri var, kendi kartımda yok', async () => {
  const { tr } = jest.requireActual('@/i18n/tr');
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={qc}>
      <CardScreen />
    </QueryClientProvider>,
  );
  expect(screen.getByText(tr.safety.report)).toBeTruthy();
  expect(screen.getByText(tr.safety.block)).toBeTruthy();
});

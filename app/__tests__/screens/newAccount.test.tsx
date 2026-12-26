import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Alert } from 'react-native';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockRpc = jest.fn();
let mockTables: Record<string, unknown[]> = {};
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a), replace: (...a: unknown[]) => mockReplace(...a) }, Stack: { Screen: () => null } }));
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('@/hooks/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }) }));
jest.mock('@/hooks/useBlocks', () => ({ BLOCKS_KEY: ['blocks'], useBlocks: () => ({ blocked: new Set(), isBlocked: () => false }) }));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => mockRpc(...a),
    from: (t: string) => {
      const res = Promise.resolve({ data: mockTables[t] ?? [], error: null });
      const q: any = { upsert: () => res, select: () => q, order: () => res, eq: () => res };
      return q;
    },
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }), signOut: jest.fn() },
  },
}));
import Groups from '@/app/(tabs)/groups/index';
import Profile from '@/app/(tabs)/profile';
import ProfileSetup from '@/app/(auth)/profile-setup';
import { tr } from '@/i18n/tr';

const show = (el: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}>{el}</QueryClientProvider>);

beforeEach(() => { jest.clearAllMocks(); mockTables = {}; });

test('adsız basınca uyarır, ad yazınca klavyeden de grup kurulur', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockRpc.mockResolvedValue({ data: { id: 'g1', name: 'Cuma' }, error: null });
  await show(<Groups />);
  await fireEvent.press(await screen.findByText(tr.groups.create));
  expect(alert).toHaveBeenCalledWith(tr.groups.nameRequired);
  expect(mockRpc).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText(tr.groups.namePlaceholder), ' Cuma ');
  await fireEvent(screen.getByLabelText(tr.groups.namePlaceholder), 'submitEditing');
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/groups/g1'));
  expect(mockRpc).toHaveBeenCalledWith('create_group', { p_name: 'Cuma' });
});

test('grubu olmayan yeni hesapta profil kart için gruba yönlendirir', async () => {
  await show(<Profile />);
  await fireEvent.press(await screen.findByText(tr.cards.goGroups));
  expect(mockPush).toHaveBeenCalledWith('/groups');
});

test('hiç maç oynanmamış grupta da oyuncu kartım görünür', async () => {
  mockTables = { groups: [{ id: 'g1', name: 'Cuma' }] };
  await show(<Profile />);
  await fireEvent.press(await screen.findByText(`${tr.cards.myCard} · Cuma`));
  expect(mockPush).toHaveBeenCalledWith('/card/g1/u1');
});

test('profil kaydedilince açılış ekranının "profil yok" yanıtı tazelenir', async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  let profile: unknown = null;
  await qc.fetchQuery({ queryKey: ['me', 'u1'], queryFn: async () => profile });
  await render(<QueryClientProvider client={qc}><ProfileSetup /></QueryClientProvider>);
  profile = { id: 'u1' };
  await fireEvent.changeText(screen.getByLabelText(tr.profile.nameLabel), 'Emre');
  await fireEvent.press(screen.getByText(tr.common.save));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  expect(qc.getQueryData(['me', 'u1'])).toEqual({ id: 'u1' });
});

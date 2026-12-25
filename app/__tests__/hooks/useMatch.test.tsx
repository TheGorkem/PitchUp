import { render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Text } from 'react-native';
import { useMatch } from '@/hooks/useMatch';

// Gerçek supabase-js gibi: aynı adla istenen kanal, zaten açık olan kanalı geri verir;
// açık kanala yeni dinleyici eklemek hata fırlatır.
const mockOpen = new Map<string, { subscribed: boolean }>();
jest.mock('@/lib/supabase', () => ({
  supabase: {
    channel: (name: string) => {
      const state = mockOpen.get(name) ?? { subscribed: false };
      mockOpen.set(name, state);
      const ch = {
        on: () => {
          if (state.subscribed) throw new Error(`cannot add callbacks for ${name} after subscribe()`);
          return ch;
        },
        subscribe: () => {
          state.subscribed = true;
          return ch;
        },
      };
      return ch;
    },
    removeChannel: () => undefined,
  },
}));
jest.mock('@/api/matches', () => ({ fetchMatch: async () => null }));

function Probe() {
  useMatch('m1');
  return <Text>ok</Text>;
}

test('aynı maçı iki ekran aynı anda açınca çökmez (maç detayı + skor ekranı)', async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await expect(
    render(
      <QueryClientProvider client={qc}>
        <Probe />
        <Probe />
      </QueryClientProvider>,
    ),
  ).resolves.toBeTruthy();
});

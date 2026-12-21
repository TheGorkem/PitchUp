import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '@/hooks/useSession';
import { usePush } from '@/hooks/usePush';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

export default function RootLayout() {
  const { session } = useSession();
  usePush(!!session);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          {/* Sekmeler kendi başlıklarını gösteriyor; dış başlık "(tabs)" yazıp içeriği örtüyordu. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

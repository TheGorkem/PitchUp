import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '@/hooks/useSession';
import { usePush } from '@/hooks/usePush';
import { useSignOutRedirect } from '@/hooks/useSignOutRedirect';
import { night, nightStackOptions } from '@/theme';

/** Gece yeşili: gezinme çubukları, sekmeler ve geri düğmesi koyu temada. */
const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: night.green, background: night.bg, card: night.bg, text: night.text, border: 'rgba(255,255,255,0.05)' },
};

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

export default function RootLayout() {
  const { session } = useSession();
  usePush(!!session);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SignOutRedirect session={session} />
        <ThemeProvider value={navTheme}>
          <Stack screenOptions={{ ...nightStackOptions, headerBackButtonDisplayMode: 'minimal' }}>
            {/* Sekmeler kendi başlıklarını gösteriyor; dış başlık "(tabs)" yazıp içeriği örtüyordu. */}
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

/** useSignOutRedirect önbelleğe erişmek için QueryClientProvider'ın içinde çalışmalı. */
function SignOutRedirect({ session }: { session: ReturnType<typeof useSession>['session'] }) {
  useSignOutRedirect(session);
  return null;
}

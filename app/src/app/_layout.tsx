import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '@/hooks/useSession';
import { usePush } from '@/hooks/usePush';
import { useSignOutRedirect } from '@/hooks/useSignOutRedirect';
import { useTheme } from '@/theme';
import { AppThemeProvider } from '@/hooks/useAppTheme';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <Root />
    </AppThemeProvider>
  );
}

function Root() {
  const { night, stackOptions, mode } = useTheme();
  const { session } = useSession();
  usePush(!!session);
  // Gezinme çubukları, sekmeler ve geri düğmesi seçilen temada.
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, primary: night.green, background: night.bg, card: night.bg, text: night.text, border: night.glassBorder } };
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: night.bg }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <QueryClientProvider client={queryClient}>
        <SignOutRedirect session={session} />
        <ThemeProvider value={navTheme}>
          <Stack screenOptions={{ ...stackOptions, headerBackButtonDisplayMode: 'minimal' }}>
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

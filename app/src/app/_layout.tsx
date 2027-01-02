import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSession } from '@/hooks/useSession';
import { useArcadeSync } from '@/hooks/useArcade';
import { usePush } from '@/hooks/usePush';
import { useSignOutRedirect } from '@/hooks/useSignOutRedirect';
import { useTheme } from '@/theme';
import { AppThemeProvider } from '@/hooks/useAppTheme';
import { OfflineBanner } from '@/components/OfflineBanner';
import { CACHE_BUSTER, PERSIST_MAX_AGE, persister, shouldPersist, wireOnlineManager } from '@/lib/offline';

// Çevrimdışı kullanım: son veriler telefona kaydedilir (7 gün), bağlantı yokken onlar gösterilir.
// gcTime saklama süresinden kısa olursa kaydedilen veri hemen atılır.
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, gcTime: PERSIST_MAX_AGE } } });
wireOnlineManager();
const persistOptions = { persister, maxAge: PERSIST_MAX_AGE, buster: CACHE_BUSTER, dehydrateOptions: { shouldDehydrateQuery: shouldPersist } };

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
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions} onSuccess={() => queryClient.resumePausedMutations()}>
        <OfflineBanner />
        <SignOutRedirect session={session} />
        <ArcadeSync session={session} />
        <ThemeProvider value={navTheme}>
          <Stack screenOptions={{ ...stackOptions, headerBackButtonDisplayMode: 'minimal' }}>
            {/* Sekmeler kendi başlıklarını gösteriyor; dış başlık "(tabs)" yazıp içeriği örtüyordu. */}
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

/** Oyun skorlarını gönderir; sıralamayı tazelemek için önbelleğe erişir. */
function ArcadeSync({ session }: { session: ReturnType<typeof useSession>['session'] }) {
  useArcadeSync(session);
  return null;
}

/** useSignOutRedirect önbelleğe erişmek için PersistQueryClientProvider'ın içinde çalışmalı. */
function SignOutRedirect({ session }: { session: ReturnType<typeof useSession>['session'] }) {
  useSignOutRedirect(session);
  return null;
}

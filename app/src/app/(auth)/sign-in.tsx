import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text } from 'react-native';
import { router, Stack } from 'expo-router';
import { tr } from '@/i18n/tr';
import { appleAvailable, googleAvailable, signInAsTestUser, signInWithApple, signInWithEmail, signInWithGoogle, signUpWithEmail } from '@/api/auth';
import { EmailLogin } from '@/components/EmailLogin';
import { AppError } from '@/lib/errors';
import { DEV_PASSWORD, DevLogin, devLoginEnabled } from '@/components/DevLogin';
import { makeStyles, radius, useTheme } from '@/theme';

export default function SignIn() {
  const { night, glass, primaryGlow, nightText } = useTheme();
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  const run = (fn: () => Promise<boolean>) => async () => {
    setBusy(true);
    try {
      if (await fn()) router.replace('/');
    } catch (e) {
      Alert.alert(e instanceof AppError ? e.message : tr.auth.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title}>{tr.auth.title}</Text>
      <Text style={styles.subtitle}>{tr.auth.subtitle}</Text>
      <EmailLogin disabled={busy} onSubmit={(mode, email, password) => run(() => (mode === 'signUp' ? signUpWithEmail : signInWithEmail)(email, password))()} />
      {appleAvailable ? (
        <Pressable accessibilityRole="button" disabled={busy} onPress={run(signInWithApple)} style={[styles.button, styles.apple]}>
          <Text style={styles.appleText}>{tr.auth.apple}</Text>
        </Pressable>
      ) : null}
      {googleAvailable ? (
        <Pressable accessibilityRole="button" disabled={busy} onPress={run(signInWithGoogle)} style={styles.button}>
          <Text style={nightText}>{tr.auth.google}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" onPress={() => router.push('/arcade')} hitSlop={8} style={styles.play}>
        <Text style={styles.playText}>{tr.arcade.playOffline}</Text>
      </Pressable>
      {devLoginEnabled() ? (
        <DevLogin disabled={busy} onPick={(email) => run(() => signInAsTestUser(email, DEV_PASSWORD))()} />
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 36, fontWeight: '800', textAlign: 'center', color: night.green },
  subtitle: { textAlign: 'center', marginBottom: 28, color: night.textMuted, fontSize: 15 },
  button: { ...glass, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center' },
  apple: { backgroundColor: '#fff', borderColor: '#fff' },
  play: { alignItems: 'center', paddingVertical: 12 },
  playText: { color: night.green, fontWeight: '600', fontSize: 15 },
  appleText: { color: '#000', fontWeight: '600', fontSize: 16 },
}));

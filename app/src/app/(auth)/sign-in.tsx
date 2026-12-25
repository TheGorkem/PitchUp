import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { tr } from '@/i18n/tr';
import { appleAvailable, signInAsTestUser, signInWithApple, signInWithGoogle } from '@/api/auth';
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
    } catch {
      Alert.alert(tr.auth.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title}>{tr.auth.title}</Text>
      <Text style={styles.subtitle}>{tr.auth.subtitle}</Text>
      {appleAvailable ? (
        <Pressable accessibilityRole="button" disabled={busy} onPress={run(signInWithApple)} style={[styles.button, styles.apple]}>
          <Text style={styles.appleText}>{tr.auth.apple}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={run(signInWithGoogle)} style={styles.button}>
        <Text style={nightText}>{tr.auth.google}</Text>
      </Pressable>
      {devLoginEnabled() ? (
        <DevLogin disabled={busy} onPick={(email) => run(() => signInAsTestUser(email, DEV_PASSWORD))()} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: night.bg },
  title: { fontSize: 36, fontWeight: '800', textAlign: 'center', color: night.green },
  subtitle: { textAlign: 'center', marginBottom: 28, color: night.textMuted, fontSize: 15 },
  button: { ...glass, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center' },
  apple: { backgroundColor: '#fff', borderColor: '#fff' },
  appleText: { color: '#000', fontWeight: '600', fontSize: 16 },
}));

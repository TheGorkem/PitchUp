import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { tr } from '@/i18n/tr';
import { appleAvailable, signInAsTestUser, signInWithApple, signInWithGoogle } from '@/api/auth';
import { DEV_PASSWORD, DevLogin, devLoginEnabled } from '@/components/DevLogin';

export default function SignIn() {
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
        <Text>{tr.auth.google}</Text>
      </Pressable>
      {devLoginEnabled() ? (
        <DevLogin disabled={busy} onPick={(email) => run(() => signInAsTestUser(email, DEV_PASSWORD))()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', textAlign: 'center' },
  subtitle: { textAlign: 'center', marginBottom: 24, color: '#555' },
  button: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, alignItems: 'center' },
  apple: { backgroundColor: '#000', borderColor: '#000' },
  appleText: { color: '#fff', fontWeight: '600' },
});

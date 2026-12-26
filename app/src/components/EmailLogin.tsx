import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { tr } from '@/i18n/tr';
import { makeStyles, radius, useTheme } from '@/theme';

export const MIN_PASSWORD = 8;
type Mode = 'signIn' | 'signUp';
type Props = { disabled?: boolean; onSubmit: (mode: Mode, email: string, password: string) => void };

/** E-posta ve şifreyle giriş ya da yeni hesap. */
export function EmailLogin({ disabled, onSubmit }: Props) {
  const { night, primaryGlow } = useTheme();
  const styles = useStyles();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signUp = mode === 'signUp';
  const ready = /^\S+@\S+\.\S+$/.test(email.trim()) && password.length >= (signUp ? MIN_PASSWORD : 1) && !disabled;
  return (
    <View style={styles.box}>
      <TextInput accessibilityLabel={tr.auth.email} placeholder={tr.auth.email} placeholderTextColor={night.textFaint} value={email} onChangeText={setEmail}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" style={styles.input} />
      <TextInput accessibilityLabel={tr.auth.password} placeholder={signUp ? tr.auth.newPassword(MIN_PASSWORD) : tr.auth.password} placeholderTextColor={night.textFaint}
        value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={signUp ? 'new-password' : 'current-password'}
        textContentType={signUp ? 'newPassword' : 'password'} style={styles.input} />
      <Pressable accessibilityRole="button" disabled={!ready} onPress={() => onSubmit(mode, email.trim(), password)}
        style={[styles.submit, primaryGlow, !ready && { opacity: 0.5 }]}>
        <Text style={styles.submitText}>{signUp ? tr.auth.signUp : tr.auth.signIn}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setMode(signUp ? 'signIn' : 'signUp')}>
        <Text style={styles.toggle}>{signUp ? tr.auth.toSignIn : tr.auth.toSignUp}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((night, glass) => ({
  box: { gap: 12, marginBottom: 12 },
  input: { ...glass, borderRadius: radius.control, height: 54, paddingHorizontal: 16, color: night.text, fontSize: 16 },
  submit: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontWeight: '600', fontSize: 17 },
  toggle: { color: night.green, fontSize: 15, fontWeight: '600', textAlign: 'center', paddingVertical: 6 },
}));

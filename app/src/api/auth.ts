import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { supabase } from '@/lib/supabase';
import { AppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/**
 * Google kimlikleri girilmemişse düğme gösterilmez; iOS'ta kimliksiz configure uygulamayı hataya düşürür.
 * Expo Go'da yerel modül bulunmaz, orada da kapalıdır.
 */
export const googleAvailable = !isRunningInExpoGo() && !!webClientId && (Platform.OS !== 'ios' || !!iosClientId);

// Paketi yüklemek bile yerel modülü ister ve yoksa hata fırlatır; bu yüzden yalnızca gerektiğinde yüklenir.
const googleSignin = () =>
  (require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin')).GoogleSignin;

if (googleAvailable) googleSignin().configure({ webClientId, iosClientId });

export const appleAvailable = Platform.OS === 'ios';

/** true: giriş yapıldı, false: kullanıcı vazgeçti. */
export async function signInWithApple(): Promise<boolean> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  try {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME],
      nonce: hashedNonce,
    });
    if (!cred.identityToken) throw new Error('no_identity_token');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: rawNonce });
    if (error) throw error;
    return true;
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') return false;
    throw e;
  }
}

export async function signInWithGoogle(): Promise<boolean> {
  const google = googleSignin();
  await google.hasPlayServices();
  const res = await google.signIn();
  if (res.type !== 'success') return false;
  if (!res.data.idToken) throw new Error('no_id_token');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: res.data.idToken });
  if (error) throw error;
  return true;
}

const authError = (code: string | undefined) =>
  new AppError(code ?? 'unknown', (tr.auth.errors as Record<string, string>)[code ?? ''] ?? tr.auth.failed);

export async function signInWithEmail(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw authError(error.code);
  return true;
}

/** Yeni hesap. Supabase'de e-posta onayı açıksa oturum gelmez, önce onay istenir. */
export async function signUpWithEmail(email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw authError(error.code);
  if (!data.session) throw authError('email_not_confirmed');
  return true;
}

/** Yerel denemede seed.sql'deki test hesabıyla giriş. */
export async function signInAsTestUser(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return true;
}

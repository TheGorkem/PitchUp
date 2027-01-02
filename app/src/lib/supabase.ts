import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** supabase-js'in varsayılan anahtarı; çevrimdışı açılışta oturum buradan okunur. */
export const AUTH_STORAGE_KEY = `sb-${url.replace(/^https?:\/\//, '').split(/[.:/]/)[0]}-auth-token`;

export const supabase = createClient<Database>(url, anonKey, {
  auth: { storage: AsyncStorage, storageKey: AUTH_STORAGE_KEY, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

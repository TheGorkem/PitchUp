import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { AUTH_STORAGE_KEY, supabase } from '@/lib/supabase';

/** Yenileme bu sürede bitmezse telefondaki oturumla devam edilir. */
const STORED_AFTER = 1500;

async function storedSession(): Promise<Session | null> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(AUTH_STORAGE_KEY)) ?? 'null') as Session | null;
    return s?.user?.id ? s : null;
  } catch {
    return null;
  }
}

/**
 * Oturum anahtarı bir saatte dolar ve internetsizken yenilenemez; o durumda supabase oturumu boş bildirir.
 * Kullanıcı çevrimdışı diye giriş ekranına düşmesin: telefondaki oturum kullanılır. Sunucu oturumu reddederse çıkış yapılır.
 */
export function useSession(): { session: Session | null; loading: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    let settled = false;
    const done = (s: Session | null) => {
      if (!alive) return;
      setSession(s);
      setLoading(false);
    };
    const timer = setTimeout(async () => {
      const s = await storedSession();
      if (s && !settled) done(s);
    }, STORED_AFTER);
    void supabase.auth.getSession().then(async ({ data, error }) => {
      const s = data.session ?? (error && isAuthRetryableFetchError(error) ? await storedSession() : null);
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done(s);
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      // Açılıştaki boş bildirim "yenilenemedi" de olabilir; kararı getSession verir.
      if (e === 'INITIAL_SESSION' && !s) return;
      settled = true;
      clearTimeout(timer);
      done(s);
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);
  return { session, loading };
}

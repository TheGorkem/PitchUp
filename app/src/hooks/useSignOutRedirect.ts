import { useEffect, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Oturum açıkken kapanırsa (Çıkış yap, Hesabımı sil, süresi dolan oturum) giriş ekranına
 * döner ve önceki kullanıcının önbellekteki verisini siler. Açılışta oturum yoksa
 * yönlendirmeyi açılış ekranı (index) yapar, burası karışmaz.
 */
export function useSignOutRedirect(session: Session | null) {
  const qc = useQueryClient();
  const had = useRef(false);
  useEffect(() => {
    if (session) {
      had.current = true;
      return;
    }
    if (!had.current) return;
    had.current = false;
    qc.clear();
    router.replace('/sign-in');
  }, [session, qc]);
}

import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { liveOutbox } from '@/live/liveOutbox';

/** Canlı ekran kapalıyken de bekleyen golleri gönderir: açılışta, uygulama öne gelince ve internet dönünce. */
export function useOutboxSync(signedIn: boolean) {
  useEffect(() => {
    if (!signedIn) return;
    const flush = () => void liveOutbox.flush().catch(() => {});
    flush();
    const app = AppState.addEventListener('change', (s) => s === 'active' && flush());
    const net = NetInfo.addEventListener((s) => s.isConnected && flush());
    return () => {
      app.remove();
      net();
    };
  }, [signedIn]);
}

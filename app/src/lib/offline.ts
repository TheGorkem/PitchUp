import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager } from '@tanstack/react-query';
import { Platform } from 'react-native';

/** Telefona kaydedilen son veriler en fazla bu kadar eski olabilir. */
export const PERSIST_MAX_AGE = 7 * 24 * 3600_000;
/** Uygulama verinin biçimini değiştirirse bunu artır; eski önbellek atılır. */
export const CACHE_BUSTER = 'v1';

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'halisaha:cache', throttleTime: 1000 });

export const shouldPersist = (q: { state: { status: string } }) => q.state.status === 'success';

/** Wi-Fi'ye bağlı ama internet yoksa da çevrimdışı say; bilinmiyorsa (null) çevrimiçi kabul et. */
export const isOnline = (s: { isConnected: boolean | null; isInternetReachable: boolean | null | undefined }) =>
  !!s.isConnected && s.isInternetReachable !== false;

/** react-query bağlantı durumunu telefondan öğrensin: çevrimdışıyken istekler bekler, bağlantı gelince devam eder. */
export function wireOnlineManager() {
  // Tarayıcıda react-query zaten pencerenin online/offline olaylarını dinliyor.
  if (Platform.OS === 'web') return;
  onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((s) => setOnline(isOnline(s))));
}

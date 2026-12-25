import { useSyncExternalStore } from 'react';
import { Text, View } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';

export function useOnline() {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
  );
}

/** Bağlantı yokken ekranın üstünde ince uyarı: son kaydedilen veriler gösteriliyor. */
export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  if (online) return null;
  return (
    <View accessibilityRole="alert" style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <Text style={styles.title}>{tr.offline.title}</Text>
      <Text style={styles.hint}>{tr.offline.hint}</Text>
    </View>
  );
}

const useStyles = makeStyles((night) => ({
  bar: { backgroundColor: night.orange, paddingHorizontal: 16, paddingBottom: 8, gap: 2 },
  title: { color: '#1A1206', fontWeight: '800', fontSize: 14 },
  hint: { color: '#1A1206', fontSize: 12 },
}));

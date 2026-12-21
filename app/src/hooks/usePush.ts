import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { registerForPush, routeForNotification } from '@/lib/push';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Oturum açıkken token kaydeder; bildirime dokununca ilgili maç ekranını açar. */
export function usePush(signedIn: boolean) {
  useEffect(() => {
    // Bildirimler sadece telefonda; web önizlemesinde (geliştirme) atlanır.
    if (!signedIn || Platform.OS === 'web') return;
    registerForPush().catch((e) => console.warn('push kaydı', e));
    const open = (r: Notifications.NotificationResponse | null) => {
      const path = routeForNotification(r?.notification.request.content.data as Parameters<typeof routeForNotification>[0]);
      if (path) router.push(path as never);
    };
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [signedIn]);
}

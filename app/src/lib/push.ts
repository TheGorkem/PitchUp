import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from '@/lib/supabase';

type PushData = { match_id?: unknown; kind?: unknown } | undefined;

/** Bildirime dokununca açılacak ekran; maç yoksa null. */
export function routeForNotification(data: PushData): string | null {
  if (!data || typeof data.match_id !== 'string') return null;
  const base = `/match/${data.match_id}`;
  switch (data.kind) {
    case 'rating_open':
      return `${base}/rate`;
    case 'results_ready':
      return `${base}/summary`;
    case 'score_pending':
    case 'score_disputed':
      return `${base}/approve`;
    case 'court_accused':
      return `${base}/court`;
    case 'teams_final':
    case 'teams_need_update':
    case 'captain':
      return `${base}/teams`;
    default:
      return base;
  }
}

/** İzin ister, Expo push token'ını alıp sunucuya kaydeder. İzin yoksa ya da simülatörse null. */
export async function registerForPush(): Promise<string | null> {
  if (!Device.isDevice) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  const { error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS });
  if (error) throw error;
  return token;
}

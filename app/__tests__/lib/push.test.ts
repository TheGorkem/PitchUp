import * as Notifications from 'expo-notifications';
import { supabase } from '@/lib/supabase';
import { registerForPush, routeForNotification } from '@/lib/push';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(async () => ({ data: null, error: null })) } }));
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra: { eas: { projectId: 'proj' } } } } }));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[abc]' })),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { DEFAULT: 3 },
}));
jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

const perm = (status: string) => ({ status, granted: status === 'granted', canAskAgain: true });

beforeEach(() => jest.clearAllMocks());

test('bildirime dokununca ilgili maç ekranı', () => {
  expect(routeForNotification({ match_id: 'm1', kind: 'rating_open' })).toBe('/match/m1/rate');
  expect(routeForNotification({ match_id: 'm1', kind: 'results_ready' })).toBe('/match/m1/summary');
  expect(routeForNotification({ match_id: 'm1', kind: 'captain' })).toBe('/match/m1/teams');
  expect(routeForNotification({ match_id: 'm1', kind: 'court_accused' })).toBe('/match/m1/court');
  expect(routeForNotification({ match_id: 'm1', kind: 'teams_need_update' })).toBe('/match/m1/teams');
  expect(routeForNotification({ match_id: 'm1', kind: 'reminder' })).toBe('/match/m1');
  expect(routeForNotification({ match_id: 'm1', kind: 'score_pending' })).toBe('/match/m1/approve');
  expect(routeForNotification({ match_id: 'm1', kind: 'score_disputed' })).toBe('/match/m1/approve');
  expect(routeForNotification({ kind: 'reminder' })).toBeNull();
  expect(routeForNotification(undefined)).toBeNull();
});

test('izin verilirse token sunucuya kaydedilir', async () => {
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue(perm('undetermined'));
  (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue(perm('granted'));
  await expect(registerForPush()).resolves.toBe('ExponentPushToken[abc]');
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proj' });
  expect(supabase.rpc).toHaveBeenCalledWith('register_push_token', { p_token: 'ExponentPushToken[abc]', p_platform: 'ios' });
});

test('izin verilmezse kayıt yapılmaz', async () => {
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue(perm('undetermined'));
  (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue(perm('denied'));
  await expect(registerForPush()).resolves.toBeNull();
  expect(supabase.rpc).not.toHaveBeenCalled();
});

import { isOnline, PERSIST_MAX_AGE, shouldPersist } from '@/lib/offline';

test('bağlantı var ama internete ulaşılamıyorsa çevrimdışı sayılır', () => {
  expect(isOnline({ isConnected: true, isInternetReachable: true })).toBe(true);
  expect(isOnline({ isConnected: true, isInternetReachable: null })).toBe(true);
  expect(isOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
  expect(isOnline({ isConnected: false, isInternetReachable: null })).toBe(false);
});

test('yalnızca başarılı sorgular telefona kaydedilir, en fazla 7 gün saklanır', () => {
  expect(shouldPersist({ state: { status: 'success' } })).toBe(true);
  expect(shouldPersist({ state: { status: 'error' } })).toBe(false);
  expect(shouldPersist({ state: { status: 'pending' } })).toBe(false);
  expect(PERSIST_MAX_AGE).toBe(7 * 24 * 3600_000);
});

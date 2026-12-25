import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { shareView } from '@/lib/share';

jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn(async () => 'file:///tmp/kart.png') }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => undefined) }));

test('görünümü yüksek çözünürlüklü PNG olarak yakalar ve paylaşım menüsünü açar', async () => {
  const ref = { current: {} };
  await expect(shareView(ref, 'Kadro')).resolves.toBe(true);
  expect(captureRef).toHaveBeenCalledWith(ref, expect.objectContaining({ format: 'png', result: 'tmpfile', width: 1080 }));
  expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///tmp/kart.png', expect.objectContaining({ mimeType: 'image/png', dialogTitle: 'Kadro', UTI: 'public.png' }));
});

test('paylaşım yoksa ya da görünüm hazır değilse false döner', async () => {
  await expect(shareView({ current: null }, 'Kadro')).resolves.toBe(false);
  (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
  await expect(shareView({ current: {} }, 'Kadro')).resolves.toBe(false);
});

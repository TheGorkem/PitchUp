import type { RefObject } from 'react';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

/** Paylaşım kartlarının dışa aktarılan genişliği (hikâye boyutu 1080×1920). */
export const SHARE_WIDTH = 1080;

/** Görünümü PNG olarak yakalar ve sistemin paylaşım menüsünü açar. Paylaşılamıyorsa false. */
export async function shareView(ref: RefObject<unknown>, dialogTitle: string): Promise<boolean> {
  if (!ref.current) return false;
  if (!(await Sharing.isAvailableAsync())) return false;
  const uri = await captureRef(ref as RefObject<never>, { format: 'png', quality: 1, result: 'tmpfile', width: SHARE_WIDTH });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
  return true;
}

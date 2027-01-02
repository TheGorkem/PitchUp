import { Stack } from 'expo-router';
import { ArcadeHome } from '@/components/arcade/ArcadeHome';
import { tr } from '@/i18n/tr';

/** Giriş yapmadan açılan oyun listesi (giriş ekranından gelinir). */
export default function GuestArcade() {
  return (
    <>
      <Stack.Screen options={{ title: tr.arcade.title }} />
      <ArcadeHome uid={undefined} />
    </>
  );
}

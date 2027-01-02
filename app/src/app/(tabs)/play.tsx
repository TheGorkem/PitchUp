import { Tabs } from 'expo-router';
import { ArcadeHome } from '@/components/arcade/ArcadeHome';
import { useSession } from '@/hooks/useSession';
import { tr } from '@/i18n/tr';

export default function Play() {
  const { session } = useSession();
  return (
    <>
      <Tabs.Screen options={{ title: tr.arcade.title }} />
      <ArcadeHome uid={session?.user.id} />
    </>
  );
}

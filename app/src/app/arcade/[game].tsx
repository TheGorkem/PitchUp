import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { ArcadeGame } from '@/components/arcade/ArcadeGame';
import { isGameId } from '@/domain/arcade';
import { useSession } from '@/hooks/useSession';
import { tr } from '@/i18n/tr';

export default function GameScreen() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const { session } = useSession();
  if (!isGameId(game)) return <Redirect href="/" />;
  return (
    <>
      {/* Kenardan geri kaydırma şut çekerken ekranı kapatmasın; geri düğmesi durur. */}
      <Stack.Screen options={{ title: tr.arcade.games[game].name, gestureEnabled: false }} />
      <ArcadeGame game={game} uid={session?.user.id} />
    </>
  );
}

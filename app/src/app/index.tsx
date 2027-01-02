import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { fetchMyProfile } from '@/api/profile';
import { useSession } from '@/hooks/useSession';

/** Açılış yönlendirmesi: oturum yoksa giriş, profil yoksa profil kurulumu, varsa gruplar. */
export default function Index() {
  const { session, loading } = useSession();
  const profile = useQuery({ queryKey: ['me', session?.user.id], queryFn: fetchMyProfile, enabled: !!session });

  // Profil telefonda kayıtlı değil ve alınamıyor (bağlantı yok): beklemek ya da yeni hesap sanmak yerine internetsiz oynanan oyunlara.
  if (session && !profile.data && (profile.isError || (profile.isPending && profile.fetchStatus === 'paused'))) return <Redirect href="/play" />;
  if (loading || (session && profile.isPending)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!session) return <Redirect href="/sign-in" />;
  if (!profile.data) return <Redirect href="/profile-setup" />;
  return <Redirect href="/groups" />;
}

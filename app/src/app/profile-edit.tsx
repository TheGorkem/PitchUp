import { Alert, ScrollView } from 'react-native';
import { router, Stack } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMyProfile, removeMyAvatar, saveMyProfile, uploadMyAvatar } from '@/api/profile';
import { ProfileForm } from '@/components/ProfileForm';
import { PhotoPicker } from '@/components/PhotoPicker';
import type { Position } from '@/domain/types';
import { tr } from '@/i18n/tr';

/** Profil düzenleme: fotoğraf, ad, lakap, forma numarası, mevki. */
export default function ProfileEdit() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['my-profile'], queryFn: fetchMyProfile });
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['my-profile'] }), qc.invalidateQueries({ queryKey: ['me'] }), qc.invalidateQueries({ queryKey: ['group'] })]);
  const save = useMutation({
    mutationFn: saveMyProfile,
    onSuccess: async () => {
      await refresh();
      router.back();
    },
    onError: () => Alert.alert(tr.common.error),
  });
  const p = me.data;
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: tr.profile.editTitle }} />
      {p ? (
        <>
          <PhotoPicker
            name={p.display_name}
            id={p.id}
            photoUrl={p.avatar_url}
            onPicked={async (uri, mime) => {
              await uploadMyAvatar(uri, mime);
              await refresh();
            }}
            onRemove={async () => {
              await removeMyAvatar();
              await refresh();
            }}
          />
          <ProfileForm
            initial={{
              displayName: p.display_name,
              position: (p.preferred_position as Position | null) ?? null,
              nickname: p.nickname,
              shirtNumber: p.shirt_number,
            }}
            onSave={(v) => save.mutate(v)}
            saving={save.isPending}
          />
        </>
      ) : null}
    </ScrollView>
  );
}

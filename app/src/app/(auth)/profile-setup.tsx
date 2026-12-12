import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { Alert } from 'react-native';
import { ProfileForm } from '@/components/ProfileForm';
import { saveMyProfile } from '@/api/profile';
import { tr } from '@/i18n/tr';

export default function ProfileSetup() {
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: saveMyProfile,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
      router.replace('/');
    },
    onError: () => Alert.alert(tr.common.error),
  });
  return (
    <>
      <Stack.Screen options={{ title: tr.profile.setupTitle }} />
      <ProfileForm onSave={(p) => save.mutate(p)} saving={save.isPending} />
    </>
  );
}

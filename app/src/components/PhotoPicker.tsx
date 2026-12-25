import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { tr } from '@/i18n/tr';
import { makeStyles } from '@/theme';
import { Avatar } from './Night';

type Props = {
  name: string;
  id?: string;
  photoUrl: string | null;
  onPicked: (uri: string, mimeType: string) => Promise<void>;
  onRemove: () => Promise<void>;
};

/** Profil fotoğrafı: galeriden kare seç, yükle ya da kaldır. */
export function PhotoPicker({ name, id, photoUrl, onPicked, onRemove }: Props) {
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(tr.profile.photoDenied);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (r.canceled || !r.assets[0]) return;
    setBusy(true);
    try {
      await onPicked(r.assets[0].uri, r.assets[0].mimeType ?? 'image/jpeg');
    } catch {
      Alert.alert(tr.profile.photoFailed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.row}>
      <Avatar name={name || '?'} id={id} size={72} photoUrl={photoUrl} />
      <View style={{ gap: 8 }}>
        <Pressable accessibilityRole="button" disabled={busy} onPress={pick} style={[styles.button, busy && { opacity: 0.6 }]}>
          <Text style={styles.buttonText}>{photoUrl ? tr.profile.photoChange : tr.profile.photo}</Text>
        </Pressable>
        {photoUrl ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => onRemove().catch(() => Alert.alert(tr.common.error))}>
            <Text style={styles.remove}>{tr.profile.photoRemove}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((night, glass) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingTop: 20 },
  button: { ...glass, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { color: night.green, fontWeight: '600', fontSize: 15 },
  remove: { color: night.danger, fontSize: 14, paddingHorizontal: 16 },
}));

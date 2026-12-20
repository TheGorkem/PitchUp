import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';

/** Yerel test verisindeki (supabase/seed.sql) hesaplar. Şifre hepsinde aynı: DEV_PASSWORD. */
const NAMES = ['Organizatör', 'Emre', 'Burak', 'Can', 'Mert', 'Kerem', 'Onur', 'Serkan', 'Hakan', 'Volkan', 'Tolga', 'Barış', 'Cem', 'Arda'];
export const DEV_ACCOUNTS = NAMES.map((label, i) => ({ label, email: `test${i + 1}@halisaha.test` }));
export const DEV_PASSWORD = 'test1234';

/** Sadece EXPO_PUBLIC_DEV_LOGIN=1 iken (yerel deneme) görünür; mağaza derlemesinde bu değişken yok. */
export function devLoginEnabled(flag: string | undefined = process.env.EXPO_PUBLIC_DEV_LOGIN): boolean {
  return flag === '1';
}

export function DevLogin({ onPick, disabled }: { onPick: (email: string) => void; disabled?: boolean }) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{tr.auth.devTitle}</Text>
      <ScrollView horizontal contentContainerStyle={styles.row}>
        {DEV_ACCOUNTS.map((a) => (
          <Pressable key={a.email} accessibilityRole="button" disabled={disabled} onPress={() => onPick(a.email)} style={styles.chip}>
            <Text>{a.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 32, gap: 8 },
  title: { color: '#888', textAlign: 'center' },
  row: { gap: 8, paddingHorizontal: 4 },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
});

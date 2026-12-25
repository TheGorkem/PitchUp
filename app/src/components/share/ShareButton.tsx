import { useState, type RefObject } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { shareView } from '@/lib/share';
import { tr } from '@/i18n/tr';
import { makeStyles, radius } from '@/theme';

/** Verilen görünümü resim olarak paylaşan düğme. */
export function ShareButton({ target, label, dialogTitle }: { target: RefObject<unknown>; label: string; dialogTitle: string }) {
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={async () => {
        setBusy(true);
        try {
          if (!(await shareView(target, dialogTitle))) Alert.alert(tr.share.unavailable);
        } catch {
          Alert.alert(tr.share.failed);
        } finally {
          setBusy(false);
        }
      }}
      style={[styles.button, busy && { opacity: 0.6 }]}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  button: { backgroundColor: night.greenSolid, borderRadius: radius.pill, height: 56, alignItems: 'center', justifyContent: 'center', ...primaryGlow },
  text: { color: '#fff', fontWeight: '600', fontSize: 17 },
}));

import { Pressable, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n/tr';

export default function Profile() {
  return (
    <View style={{ padding: 16 }}>
      <Pressable onPress={() => supabase.auth.signOut()}>
        <Text>{tr.auth.signOut}</Text>
      </Pressable>
    </View>
  );
}

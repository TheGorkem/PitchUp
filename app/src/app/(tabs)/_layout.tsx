import { Tabs } from 'expo-router';
import { tr } from '@/i18n/tr';

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="groups" options={{ title: tr.tabs.groups, headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: tr.tabs.profile }} />
    </Tabs>
  );
}

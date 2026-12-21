import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { tr } from '@/i18n/tr';
import { night } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: night.green,
        tabBarInactiveTintColor: '#6B7A73',
        tabBarStyle: { backgroundColor: night.bgRaised, borderTopColor: 'rgba(255,255,255,0.05)' },
      }}>
      <Tabs.Screen
        name="groups"
        options={{
          title: tr.tabs.groups,
          headerShown: false,
          tabBarIcon: ({ color }) => <SymbolView name="person.3.fill" tintColor={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: tr.tabs.profile,
          tabBarIcon: ({ color }) => <SymbolView name="person.crop.circle" tintColor={color} size={24} />,
        }}
      />
    </Tabs>
  );
}

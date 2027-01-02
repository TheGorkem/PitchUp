import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { tr } from '@/i18n/tr';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const { night } = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: night.green,
        tabBarInactiveTintColor: night.textFaint,
        tabBarStyle: { backgroundColor: night.bgRaised, borderTopColor: night.fill },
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
        name="play"
        options={{
          title: tr.tabs.play,
          tabBarIcon: ({ color }) => <SymbolView name="gamecontroller.fill" tintColor={color} size={24} />,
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

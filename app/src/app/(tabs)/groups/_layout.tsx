import { Stack } from 'expo-router';
import { useTheme } from '@/theme';

export default function GroupsStack() {
  const { stackOptions } = useTheme();
  return <Stack screenOptions={stackOptions} />;
}

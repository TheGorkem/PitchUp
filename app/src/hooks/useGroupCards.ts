import { useQuery } from '@tanstack/react-query';
import { fetchGroupCards } from '@/api/cards';

export const groupCardsKey = (groupId: string) => ['group-cards', groupId];

export function useGroupCards(groupId: string | undefined) {
  return useQuery({ queryKey: groupCardsKey(groupId ?? ''), queryFn: () => fetchGroupCards(groupId!), enabled: !!groupId });
}

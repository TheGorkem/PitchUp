import { useQuery } from '@tanstack/react-query';
import { fetchGroup, fetchMyGroups } from '@/api/groups';

export const useMyGroups = () => useQuery({ queryKey: ['groups'], queryFn: fetchMyGroups });
export const useGroup = (id: string) => useQuery({ queryKey: ['group', id], queryFn: () => fetchGroup(id) });

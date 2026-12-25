import { useQuery } from '@tanstack/react-query';
import { fetchMyBlocks } from '@/api/safety';

export const BLOCKS_KEY = ['blocks'];

/** Engellediğim kullanıcılar. Fotoğraf ve lakap bunlar için gizlenir. */
export function useBlocks() {
  const q = useQuery({ queryKey: BLOCKS_KEY, queryFn: fetchMyBlocks, staleTime: 60_000 });
  const set = new Set(q.data ?? []);
  return { blocked: set, isBlocked: (id: string | null | undefined) => !!id && set.has(id) };
}

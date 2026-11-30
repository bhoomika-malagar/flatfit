import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ScoreLine } from '@/lib/flats';
import type { Profile } from '@/lib/profile';
import type { ChatMessage } from './useChat';

export type Candidate = { profile: Profile; score: number; breakdown: ScoreLine[] };
export type Match = {
  id: string;
  score: number;
  breakdown: ScoreLine[];
  createdAt: string;
  other: Profile;
  lastMessage: ChatMessage | null;
  unread: number;
};
export type SwipeResult =
  | { matched: false }
  | { matched: true; match: Omit<Match, 'createdAt' | 'lastMessage' | 'unread'> };

export type Like = Candidate & { likedAt: string };

export const matchKeys = {
  candidates: ['matches', 'candidates'] as const,
  list: ['matches', 'list'] as const,
  likes: ['matches', 'likes'] as const,
};

/** People who liked you and are waiting for your answer. Checked every minute. */
export function useLikedMe() {
  return useQuery({
    queryKey: matchKeys.likes,
    queryFn: () => api<{ likes: Like[] }>('/matches/likes').then((r) => r.likes),
    refetchInterval: 60_000,
    retry: false,
  });
}

/**
 * verifiedOnly is applied by the server, so you get a full deck of verified people
 * (filtering in the browser would only hide some of the first 20).
 * It's part of the query key, so each setting is cached separately.
 */
export function useCandidates(verifiedOnly = false) {
  return useQuery({
    queryKey: [...matchKeys.candidates, { verifiedOnly }],
    queryFn: () =>
      api<{ candidates: Candidate[] }>(
        `/matches/candidates${verifiedOnly ? '?verifiedOnly=true' : ''}`,
      ).then((r) => r.candidates),
    staleTime: Infinity, // keep the deck stable while swiping; we refetch when it runs out
    retry: false, // PROFILE_REQUIRED isn't worth retrying
  });
}

export function useSwipe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { toUserId: string; action: 'LIKE' | 'PASS' }) =>
      api<SwipeResult>('/swipes', { method: 'POST', body: input }),
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: matchKeys.likes });
      if (result.matched) void qc.invalidateQueries({ queryKey: matchKeys.list });
    },
  });
}

export function useMatches() {
  return useQuery({
    queryKey: matchKeys.list,
    queryFn: () => api<{ matches: Match[] }>('/matches').then((r) => r.matches),
  });
}

export function useUnmatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/matches/${id}`, { method: 'DELETE' }),
    // Optimistic update: remove it from the list immediately, roll back if the request fails
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: matchKeys.list });
      const previous = qc.getQueryData<Match[]>(matchKeys.list);
      qc.setQueryData<Match[]>(matchKeys.list, (old) => old?.filter((m) => m.id !== id));
      return { previous };
    },
    onError: (_err, _id, ctx) => qc.setQueryData(matchKeys.list, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: matchKeys.list }),
  });
}

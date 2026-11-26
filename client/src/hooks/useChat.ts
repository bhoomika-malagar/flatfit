import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import { matchKeys } from './useMatching';

export type ChatMessage = {
  id: string;
  matchId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  deletedAt: string | null;
  createdAt: string;
};
export type Meetup = {
  id: string;
  matchId: string;
  proposedById: string;
  place: string;
  startsAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
};
type MessagePage = { messages: ChatMessage[]; nextCursor: string | null };

export const chatKeys = {
  messages: (matchId: string) => ['chat', matchId, 'messages'] as const,
  meetups: (matchId: string) => ['chat', matchId, 'meetups'] as const,
};

/**
 * Messages with CURSOR pagination. Page 0 = newest; each next page is older.
 * `pageParam` is the createdAt of the oldest message we have.
 */
export function useMessages(matchId: string) {
  return useInfiniteQuery({
    queryKey: chatKeys.messages(matchId),
    queryFn: ({ pageParam }) =>
      api<MessagePage>(
        `/matches/${matchId}/messages${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ''}`,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

/* ── Cache helpers, shared by mutations AND socket events ── */

/** Add a message to the newest page, unless it's already there (we may get it twice). */
export function addMessageToCache(qc: QueryClient, matchId: string, message: ChatMessage) {
  qc.setQueryData<InfiniteData<MessagePage>>(chatKeys.messages(matchId), (data) => {
    if (!data || data.pages.some((p) => p.messages.some((m) => m.id === message.id))) return data;
    const [newest, ...rest] = data.pages;
    return { ...data, pages: [{ ...newest!, messages: [...newest!.messages, message] }, ...rest] };
  });
}

export function updateMessagesInCache(
  qc: QueryClient,
  matchId: string,
  update: (m: ChatMessage) => ChatMessage,
) {
  qc.setQueryData<InfiniteData<MessagePage>>(
    chatKeys.messages(matchId),
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((p) => ({ ...p, messages: p.messages.map(update) })),
      },
  );
}

export function upsertMeetupInCache(qc: QueryClient, matchId: string, meetup: Meetup) {
  qc.setQueryData<Meetup[]>(chatKeys.meetups(matchId), (list = []) =>
    list.some((x) => x.id === meetup.id)
      ? list.map((x) => (x.id === meetup.id ? meetup : x))
      : [...list, meetup],
  );
}

/* ── Mutations ── */

export function useSendMessage(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      api<{ message: ChatMessage }>(`/matches/${matchId}/messages`, {
        method: 'POST',
        body: { body },
      }).then((r) => r.message),
    onSuccess: (message) => {
      addMessageToCache(qc, matchId, message);
      void qc.invalidateQueries({ queryKey: matchKeys.list }); // chat list preview
    },
  });
}

export function useDeleteMessage(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<{ message: ChatMessage }>(`/messages/${id}`, { method: 'DELETE' }),
    onSuccess: ({ message }) =>
      updateMessagesInCache(qc, matchId, (m) => (m.id === message.id ? message : m)),
  });
}

export function useMarkRead(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ count: number }>(`/matches/${matchId}/read`, { method: 'POST' }),
    onSuccess: ({ count }) => {
      if (count > 0) void qc.invalidateQueries({ queryKey: matchKeys.list }); // unread badge
    },
  });
}

export function useMeetups(matchId: string) {
  return useQuery({
    queryKey: chatKeys.meetups(matchId),
    queryFn: () => api<{ meetups: Meetup[] }>(`/matches/${matchId}/meetups`).then((r) => r.meetups),
  });
}

export function useProposeMeetup(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { place: string; startsAt: string }) =>
      api<{ meetup: Meetup }>(`/matches/${matchId}/meetups`, { method: 'POST', body: input }).then(
        (r) => r.meetup,
      ),
    onSuccess: (meetup) => upsertMeetupInCache(qc, matchId, meetup),
  });
}

export function useRespondMeetup(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACCEPTED' | 'DECLINED' | 'CANCELLED' }) =>
      api<{ meetup: Meetup }>(`/meetups/${id}`, { method: 'PATCH', body: { status } }).then(
        (r) => r.meetup,
      ),
    onSuccess: (meetup) => upsertMeetupInCache(qc, matchId, meetup),
  });
}

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { connectSocket, disconnectSocket, useTypingStore } from '@/lib/socket';
import { useAuthStore } from '@/store/auth';
import {
  addMessageToCache,
  updateMessagesInCache,
  upsertMeetupInCache,
  type ChatMessage,
  type Meetup,
} from '@/hooks/useChat';
import { matchKeys } from '@/hooks/useMatching';

/**
 * Connects the socket while logged in, and turns server events into cache updates.
 * Screens never listen to the socket directly: they read TanStack Query data as usual,
 * and it simply changes when an event arrives. One place to reason about real-time.
 */
export function RealtimeBridge() {
  const qc = useQueryClient();
  const status = useAuthStore((s) => s.status);
  const markTyping = useTypingStore((s) => s.mark);

  useEffect(() => {
    if (status !== 'authenticated') {
      disconnectSocket();
      return;
    }
    const socket = connectSocket();
    if (!socket) return;

    const refreshMatches = () => qc.invalidateQueries({ queryKey: matchKeys.list });

    const handlers = {
      'message:new': ({ matchId, message }: { matchId: string; message: ChatMessage }) => {
        addMessageToCache(qc, matchId, message);
        void refreshMatches();
      },
      'message:deleted': ({ matchId, messageId }: { matchId: string; messageId: string }) =>
        updateMessagesInCache(qc, matchId, (m) =>
          m.id === messageId ? { ...m, body: '', deletedAt: new Date().toISOString() } : m,
        ),
      'messages:read': ({ matchId, readAt }: { matchId: string; readAt: string }) =>
        updateMessagesInCache(qc, matchId, (m) => (m.readAt ? m : { ...m, readAt })),
      'meetup:updated': ({ matchId, meetup }: { matchId: string; meetup: Meetup }) =>
        upsertMeetupInCache(qc, matchId, meetup),
      typing: ({ matchId }: { matchId: string }) => markTyping(matchId),
      'match:new': refreshMatches,
      'match:removed': refreshMatches,
    };

    for (const [event, fn] of Object.entries(handlers)) socket.on(event, fn as never);
    return () => {
      for (const [event, fn] of Object.entries(handlers)) socket.off(event, fn as never);
    };
  }, [status, qc, markTyping]);

  return null;
}

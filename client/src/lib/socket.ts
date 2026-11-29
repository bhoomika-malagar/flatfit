import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { refreshSession } from './api';
import { useAuthStore } from '@/store/auth';

/**
 * One socket per browser tab, opened after login and closed on logout.
 * The access token is sent in the handshake; if it has expired, the server refuses
 * with 'UNAUTHORIZED', we refresh the token and try again.
 */
let socket: Socket | null = null;

export function getSocket() {
  return socket;
}

export function connectSocket() {
  const token = useAuthStore.getState().accessToken;
  if (!token) return null;
  if (socket) return socket;

  // Locally: same origin (Vite proxies /socket.io to the API).
  // Live: straight to Render, because Vercel's /api forwarding can't carry WebSockets.
  // That's fine here: the socket logs in with the access token, not the cookie.
  const url = import.meta.env.VITE_SOCKET_URL as string | undefined;
  socket = io(url || undefined, { auth: { token }, transports: ['websocket', 'polling'] });

  socket.on('connect_error', async (err) => {
    if (err.message !== 'UNAUTHORIZED' || !socket) return;
    if (await refreshSession()) {
      socket.auth = { token: useAuthStore.getState().accessToken };
      socket.connect();
    }
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

// Keep the handshake token fresh, so automatic reconnects (e.g. after Wi-Fi drops) use a valid one
useAuthStore.subscribe((state) => {
  if (socket && state.accessToken) socket.auth = { token: state.accessToken };
});

/** "Riya is typing…": which chats have someone typing, and when we last heard it. */
export const useTypingStore = create<{
  typingAt: Record<string, number>;
  mark: (matchId: string) => void;
}>((set) => ({
  typingAt: {},
  mark: (matchId) => set((s) => ({ typingAt: { ...s.typingAt, [matchId]: Date.now() } })),
}));

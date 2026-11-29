import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api, type SessionResponse } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import type { LoginValues, SignupValues } from '@/lib/validation';

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (values: LoginValues) =>
      api<SessionResponse>('/auth/login', { method: 'POST', body: values, auth: false }),
    onSuccess: ({ user, accessToken }) => setSession(user, accessToken),
  });
}

export function useSignup() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (values: SignupValues) =>
      api<SessionResponse>('/auth/register', { method: 'POST', body: values, auth: false }),
    onSuccess: ({ user, accessToken }) => setSession(user, accessToken),
  });
}

export function useLogout() {
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST', auth: false }),
    // Clear local state even if the request fails: the user asked to leave
    onSettled: () => {
      // Navigate BEFORE clearing the session. Otherwise the protected page re-renders
      // as a guest first and RequireAuth redirects to /login instead.
      navigate('/', { replace: true });
      clearSession();
      queryClient.clear(); // don't leave the previous user's data in the cache
    },
  });
}

export function useVerifyEmail() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (code: string) =>
      api<{ user: SessionResponse['user'] }>('/auth/verify-email', {
        method: 'POST',
        body: { code },
      }),
    onSuccess: ({ user }) => setSession(user, useAuthStore.getState().accessToken!),
  });
}

export function useResendCode() {
  return useMutation({
    mutationFn: () => api<void>('/auth/verify-email/send', { method: 'POST' }),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) =>
      api<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
        auth: false,
      }),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { email: string; code: string; newPassword: string }) =>
      api<void>('/auth/reset-password', { method: 'POST', body: input, auth: false }),
  });
}

export function useGoogleLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: { credential: string; intent: 'NEED_ROOM' | 'HAVE_ROOM' }) =>
      api<SessionResponse & { isNew: boolean }>('/auth/google', {
        method: 'POST',
        body: input,
        auth: false,
      }),
    onSuccess: ({ user, accessToken }) => setSession(user, accessToken),
  });
}

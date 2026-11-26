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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Profile, ProfileInput } from '@/lib/profile';

/**
 * Query keys name a piece of cached server data.
 * After saving, we "invalidate" the key so every screen showing it refetches.
 */
export const profileKeys = {
  me: ['profile', 'me'] as const,
  one: (userId: string) => ['profile', userId] as const,
};

export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => api<{ profile: Profile | null }>('/profiles/me').then((r) => r.profile),
  });
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.one(userId ?? ''),
    queryFn: () => api<{ profile: Profile }>(`/profiles/${userId}`).then((r) => r.profile),
    enabled: !!userId,
  });
}

/** PUT: create or replace (the quiz) */
export function useSaveProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileInput) =>
      api<{ profile: Profile }>('/profiles/me', { method: 'PUT', body: input }).then(
        (r) => r.profile,
      ),
    onSuccess: (profile) => {
      qc.setQueryData(profileKeys.me, profile);
      // New answers change who you match with (Stage 4)
      void qc.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}

/** PATCH: change a few fields (edit profile) */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ProfileInput>) =>
      api<{ profile: Profile }>('/profiles/me', { method: 'PATCH', body: input }).then(
        (r) => r.profile,
      ),
    onSuccess: (profile) => qc.setQueryData(profileKeys.me, profile),
  });
}

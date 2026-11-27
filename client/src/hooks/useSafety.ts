import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { matchKeys } from './useMatching';
import { listingKeys } from './useListings';

export type ReportReason = 'FAKE_PROFILE' | 'SCAM' | 'HARASSMENT' | 'INAPPROPRIATE' | 'OTHER';

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'SCAM', label: 'Asked for money or a deposit before meeting' },
  { value: 'FAKE_PROFILE', label: 'Fake profile or fake photos' },
  { value: 'HARASSMENT', label: 'Rude, threatening or harassing' },
  { value: 'INAPPROPRIATE', label: 'Inappropriate photos or messages' },
  { value: 'OTHER', label: 'Something else' },
];

export type DocType = 'COLLEGE_ID' | 'EMPLOYEE_ID' | 'GOVT_ID';
export const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: 'COLLEGE_ID', label: 'College ID card' },
  { value: 'EMPLOYEE_ID', label: 'Employee ID card' },
  { value: 'GOVT_ID', label: 'Government ID (cover the number)' },
];

export type MyVerification = {
  id: string;
  docType: DocType;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string | null;
  createdAt: string;
};
export type BlockedPerson = {
  userId: string;
  name: string;
  photoUrl: string | null;
  blockedAt: string;
};

export function useReport() {
  return useMutation({
    mutationFn: (input: {
      targetUserId: string;
      listingId?: string;
      reason: ReportReason;
      details: string;
    }) => api('/reports', { method: 'POST', body: input }),
  });
}

/** Blocking removes the match and hides them everywhere, so refresh those screens. */
function useRefreshAfterBlock() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: matchKeys.list }),
      qc.invalidateQueries({ queryKey: matchKeys.candidates }),
      qc.invalidateQueries({ queryKey: listingKeys.all }),
      qc.invalidateQueries({ queryKey: ['blocks'] }),
    ]);
}

export function useBlock() {
  const refresh = useRefreshAfterBlock();
  return useMutation({
    mutationFn: (userId: string) => api('/blocks', { method: 'POST', body: { userId } }),
    onSuccess: refresh,
  });
}

export function useUnblock() {
  const refresh = useRefreshAfterBlock();
  return useMutation({
    mutationFn: (userId: string) => api(`/blocks/${userId}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
}

export function useBlocked() {
  return useQuery({
    queryKey: ['blocks'],
    queryFn: () => api<{ blocked: BlockedPerson[] }>('/blocks').then((r) => r.blocked),
  });
}

export function useMyVerification() {
  return useQuery({
    queryKey: ['verification', 'me'],
    queryFn: () =>
      api<{ verification: MyVerification | null }>('/verifications/me').then((r) => r.verification),
  });
}

export function useRequestVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { docType: DocType; docPhotoUrl: string }) =>
      api<{ verification: MyVerification }>('/verifications/me', {
        method: 'POST',
        body: input,
      }).then((r) => r.verification),
    onSuccess: (v) => qc.setQueryData(['verification', 'me'], v),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { DocType, ReportReason } from './useSafety';

type Person = {
  id: string;
  name: string;
  email: string;
  isVerified: boolean;
  isSuspended: boolean;
};

export type AdminVerification = {
  id: string;
  docType: DocType;
  docPhotoUrl: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string | null;
  createdAt: string;
  reviewedAt: string | null;
  user: Person;
  reviewedBy: { name: string } | null;
};

export type AdminReport = {
  id: string;
  reason: ReportReason;
  details: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: { id: string; name: string };
  target: Person;
  listing: { id: string; title: string } | null;
  resolvedBy: { name: string } | null;
};

export type AdminStats = {
  users: number;
  verifiedPercent: number;
  matchesThisWeek: number;
  openReports: number;
  pendingVerifications: number;
  activeListings: number;
};

export function useAdminStats() {
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api<AdminStats>('/admin/stats') });
}

export function useAdminVerifications(status: AdminVerification['status']) {
  return useQuery({
    queryKey: ['admin', 'verifications', status],
    queryFn: () =>
      api<{ verifications: AdminVerification[] }>(`/admin/verifications?status=${status}`).then(
        (r) => r.verifications,
      ),
  });
}

export function useAdminReports(status: AdminReport['status']) {
  return useQuery({
    queryKey: ['admin', 'reports', status],
    queryFn: () =>
      api<{ reports: AdminReport[] }>(`/admin/reports?status=${status}`).then((r) => r.reports),
  });
}

/** Any admin decision changes the queues and the stats, so refresh everything under ['admin']. */
function useRefreshAdmin() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['admin'] });
}

export function useReviewVerification() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status: 'APPROVED' | 'REJECTED'; note?: string }) =>
      api(`/admin/verifications/${id}`, { method: 'PATCH', body }),
    onSuccess: refresh,
  });
}

export function useActOnReport() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; action: 'SUSPEND' | 'DISMISS'; note?: string }) =>
      api(`/admin/reports/${id}`, { method: 'PATCH', body }),
    onSuccess: refresh,
  });
}

export function useSetSuspended() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: ({ userId, isSuspended }: { userId: string; isSuspended: boolean }) =>
      api(`/admin/users/${userId}`, { method: 'PATCH', body: { isSuspended } }),
    onSuccess: refresh,
  });
}

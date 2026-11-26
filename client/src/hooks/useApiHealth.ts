import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

type Health = { status: 'ok' | 'degraded'; database: 'up' | 'down'; uptimeSeconds: number };

/** Pings GET /api/health. Proves the frontend ↔ backend ↔ database chain works. */
export function useApiHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => api<Health>('/health'),
    refetchInterval: 60_000,
  });
}

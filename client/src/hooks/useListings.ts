import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Listing, ListingInput, ListingPage } from '@/lib/listings';

export type ListingFilters = {
  city?: string;
  type?: Listing['type'];
  bhk?: string;
  maxRent?: number;
  sort?: 'newest' | 'rent_asc' | 'rent_desc';
  page?: number;
  /** Only rooms posted by ID-verified people */
  verifiedOnly?: boolean;
};

/** Turns { maxRent: 10000, page: 2 } into "?maxRent=10000&page=2", skipping empty values. */
function toQueryString(filters: ListingFilters) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const listingKeys = {
  all: ['listings'] as const,
  search: (f: ListingFilters) => ['listings', 'search', f] as const,
  mine: ['listings', 'mine'] as const,
  one: (id: string) => ['listings', id] as const,
};

export function useListings(filters: ListingFilters) {
  return useQuery({
    // The filters are part of the key, so each filter combination is cached separately
    queryKey: listingKeys.search(filters),
    queryFn: () => api<ListingPage>(`/listings${toQueryString(filters)}`),
    placeholderData: keepPreviousData, // keep old results on screen while the next page loads
  });
}

export function useMyListings() {
  return useQuery({
    queryKey: listingKeys.mine,
    queryFn: () => api<{ items: Listing[] }>('/listings/mine').then((r) => r.items),
  });
}

export function useListing(id: string | undefined) {
  return useQuery({
    queryKey: listingKeys.one(id ?? ''),
    queryFn: () => api<{ listing: Listing }>(`/listings/${id}`).then((r) => r.listing),
    enabled: !!id,
  });
}

/** Creating, editing or deleting changes search results, so refresh every listings query. */
function useInvalidateListings() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: listingKeys.all });
}

export function useCreateListing() {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: (input: ListingInput) =>
      api<{ listing: Listing }>('/listings', { method: 'POST', body: input }).then(
        (r) => r.listing,
      ),
    onSuccess: invalidate,
  });
}

export function useUpdateListing(id: string) {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: (input: Partial<ListingInput> & { status?: Listing['status'] }) =>
      api<{ listing: Listing }>(`/listings/${id}`, { method: 'PATCH', body: input }).then(
        (r) => r.listing,
      ),
    onSuccess: invalidate,
  });
}

export function useDeleteListing() {
  const invalidate = useInvalidateListings();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/listings/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}

import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, PageTitle, RoomArt } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { Field } from '@/components/ui/Field';
import { CityPicker } from '@/components/ui/CityPicker';
import { PhotoUploader } from '@/components/ui/PhotoUploader';
import { ReportDialog } from '@/components/safety/ReportDialog';
import { cld } from '@/lib/upload';
import { ApiRequestError } from '@/lib/api';
import { colorFor, formatDate, rupees, shortCity } from '@/lib/profile';
import { checkUpcoming, dateLimits } from '@/lib/dates';
import { CONTACT_INFO_MESSAGE, findContactInfo } from '@/lib/safety';
import type { LatLng } from '@/components/map/RoomMap';
import { AMENITIES, BHKS, FURNISHING_LABEL, type Listing, type ListingInput } from '@/lib/listings';
import { useAuthStore } from '@/store/auth';
import { useMyProfile } from '@/hooks/useProfile';
import {
  useCreateListing,
  useDeleteListing,
  useListing,
  useListings,
  useMyListings,
  useUpdateListing,
  type ListingFilters,
} from '@/hooks/useListings';

// Leaflet is ~150 KB, so the map code only loads on pages that show a map
const LocationPicker = lazy(() =>
  import('@/components/map/RoomMap').then((m) => ({ default: m.LocationPicker })),
);
const LocationView = lazy(() =>
  import('@/components/map/RoomMap').then((m) => ({ default: m.LocationView })),
);
const MapFallback = () => (
  <div className="grid aspect-[16/10] place-items-center rounded-[20px] border-2 border-ink bg-paper-deep text-sm text-ink-soft">
    Loading map…
  </div>
);

/* ─────────────────────────── Browse ─────────────────────────── */

/**
 * Filters live in the URL (?maxRent=10000&page=2), not just in React state.
 * That makes searches shareable and keeps them when you press Back.
 */
export function RoomsPage() {
  const [params, setParams] = useSearchParams();
  const { data: profile } = useMyProfile();
  const tab = params.get('tab') === 'mine' ? 'mine' : 'all';

  const filters: ListingFilters = {
    city: profile?.city,
    type: (params.get('type') as ListingFilters['type']) || undefined,
    bhk: params.get('bhk') || undefined,
    maxRent: params.get('maxRent') ? Number(params.get('maxRent')) : undefined,
    sort: (params.get('sort') as ListingFilters['sort']) || 'newest',
    page: Number(params.get('page') || 1),
    verifiedOnly: params.get('verified') === '1' || undefined,
  };

  /** Change one filter and go back to page 1 */
  function setFilter(key: string, value: string | undefined) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  return (
    <AppShell wide>
      <PageTitle
        title={`Rooms${profile ? ` in ${shortCity(profile.city)}` : ''}`}
        sub="Rooms available, and people looking for someone to rent with."
        action={
          <Link to="/rooms/new" className={buttonClasses('primary')}>
            Post a room
          </Link>
        }
      />

      <div className="mt-8 flex gap-2" role="tablist">
        {(
          [
            ['all', 'All rooms'],
            ['mine', 'My listings'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setFilter('tab', value === 'mine' ? 'mine' : undefined)}
            className={`rounded-pill border-2 border-ink px-5 py-2 text-sm font-semibold ${
              tab === value ? 'bg-ink text-paper' : 'bg-white hover:bg-paper'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'mine' ? (
        <MyListings />
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[20px] border-2 border-ink bg-white p-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Listing type">
              {(
                [
                  [undefined, 'Everything'],
                  ['HAVE_ROOM', 'Rooms available'],
                  ['NEED_ROOM', 'People looking together'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  onClick={() => setFilter('type', value)}
                  aria-pressed={filters.type === value}
                  className={`rounded-pill border-2 border-ink px-4 py-1.5 text-sm font-semibold ${
                    filters.type === value ? 'bg-butter' : 'bg-white hover:bg-paper'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={!!filters.verifiedOnly}
                onChange={(e) => setFilter('verified', e.target.checked ? '1' : undefined)}
                className="size-4 accent-ink"
              />
              Verified owners only
            </label>

            <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
              Max rent
              <select
                value={filters.maxRent ?? ''}
                onChange={(e) => setFilter('maxRent', e.target.value || undefined)}
                className="rounded-xl border-2 border-ink bg-white px-3 py-1.5"
              >
                <option value="">Any</option>
                {[6000, 8000, 10000, 12000, 15000].map((n) => (
                  <option key={n} value={n}>
                    {rupees(n)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold">
              Flat
              <select
                value={filters.bhk ?? ''}
                onChange={(e) => setFilter('bhk', e.target.value || undefined)}
                className="rounded-xl border-2 border-ink bg-white px-3 py-1.5"
              >
                <option value="">Any</option>
                {BHKS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold">
              Sort
              <select
                value={filters.sort}
                onChange={(e) => setFilter('sort', e.target.value)}
                className="rounded-xl border-2 border-ink bg-white px-3 py-1.5"
              >
                <option value="newest">Newest first</option>
                <option value="rent_asc">Rent: low to high</option>
                <option value="rent_desc">Rent: high to low</option>
              </select>
            </label>
          </div>

          <SearchResults filters={filters} onPage={(p) => setFilter('page', String(p))} />
        </>
      )}
    </AppShell>
  );
}

function SearchResults({
  filters,
  onPage,
}: {
  filters: ListingFilters;
  onPage: (p: number) => void;
}) {
  const { data, isPending, isError, isPlaceholderData } = useListings(filters);

  if (isPending) return <p className="mt-8 text-ink-soft">Loading rooms…</p>;
  if (isError) return <p className="mt-8">Couldn't load rooms. Refresh to try again.</p>;

  return (
    <>
      <p className="mt-6 text-sm text-ink-soft" aria-live="polite">
        {data.total} {data.total === 1 ? 'result' : 'results'}
      </p>

      {data.items.length === 0 ? (
        <EmptyBox
          title="No rooms match yet"
          body="Try a higher rent limit or show both listing types. New rooms are posted every day."
        />
      ) : (
        <ul
          className={`mt-4 grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
            isPlaceholderData ? 'opacity-60' : ''
          }`}
        >
          {data.items.map((l) => (
            <li key={l.id}>
              <ListingCard listing={l} />
            </li>
          ))}
        </ul>
      )}

      {data.totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pages">
          <button
            disabled={data.page <= 1}
            onClick={() => onPage(data.page - 1)}
            className={buttonClasses('outline', 'px-5 py-2')}
          >
            Previous
          </button>
          <span className="text-sm font-semibold tabular-nums">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            disabled={data.page >= data.totalPages}
            onClick={() => onPage(data.page + 1)}
            className={buttonClasses('outline', 'px-5 py-2')}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}

function MyListings() {
  const { data, isPending } = useMyListings();
  if (isPending) return <p className="mt-8 text-ink-soft">Loading your listings…</p>;
  if (!data?.length)
    return (
      <EmptyBox
        title="You haven't posted a room"
        body="Have a spare room or looking for someone to rent with? Post it here."
        action={
          <Link to="/rooms/new" className={buttonClasses('primary', 'mt-6')}>
            Post a room
          </Link>
        }
      />
    );
  return (
    <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((l) => (
        <li key={l.id}>
          <ListingCard listing={l} />
        </li>
      ))}
    </ul>
  );
}

function ListingCard({ listing: l }: { listing: Listing }) {
  return (
    <Link
      to={`/rooms/${l.id}`}
      className="group block overflow-hidden rounded-[24px] border-2 border-ink bg-white transition-transform hover:-translate-y-1"
    >
      <div className="relative border-b-2 border-ink">
        {l.photos[0] ? (
          <img
            src={cld(l.photos[0], 640, 400)}
            alt=""
            loading="lazy"
            className="aspect-[16/10] w-full object-cover"
          />
        ) : (
          <RoomArt color={colorFor(l.id)} className="aspect-[16/10] w-full" />
        )}
        {l.isBoosted && (
          <span className="absolute top-3 left-3 rounded-md border-2 border-ink bg-butter px-2 py-0.5 text-xs font-bold">
            Featured
          </span>
        )}
        {l.status !== 'ACTIVE' && (
          <span className="absolute top-3 right-3 rounded-md border-2 border-ink bg-paper-deep px-2 py-0.5 text-xs font-bold">
            {l.status === 'FILLED' ? 'Filled' : 'Archived'}
          </span>
        )}
        {l.fit != null && (
          <span className="absolute right-3 bottom-3 rounded-pill border-2 border-ink bg-white px-3 py-1 text-sm font-bold">
            {l.fit}% fit
          </span>
        )}
      </div>
      <div className="p-5">
        <p className="font-display text-2xl">
          {rupees(l.rent)}
          <span className="text-base text-ink-soft"> / month</span>
        </p>
        <h2 className="mt-1 leading-snug font-semibold group-hover:underline">{l.title}</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {l.bhk}, {FURNISHING_LABEL[l.furnishing].toLowerCase()}, {l.locality}
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Avatar
            name={l.owner.name}
            color={colorFor(l.owner.id)}
            size={28}
            photoUrl={l.owner.profile?.photoUrl}
          />
          {l.type === 'HAVE_ROOM' ? `${l.owner.name} lives here` : `Posted by ${l.owner.name}`}
        </div>
      </div>
    </Link>
  );
}

function EmptyBox({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-6 rounded-[24px] border-[3px] border-dashed border-ink/40 px-8 py-14 text-center">
      <p className="font-display text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-[44ch] text-ink-soft">{body}</p>
      {action}
    </div>
  );
}

/* ─────────────────────────── Detail ─────────────────────────── */

export function RoomDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user)!;
  const { data: l, isPending, isError } = useListing(id);
  const update = useUpdateListing(id ?? '');
  const del = useDeleteListing();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reporting, setReporting] = useState(false);

  if (isPending) return <AppShell>Loading…</AppShell>;
  if (isError || !l)
    return (
      <AppShell>
        <EmptyBox
          title="This room isn't listed anymore"
          body="It may have been filled or removed."
        />
      </AppShell>
    );

  const isOwner = l.ownerId === me.id;

  return (
    <AppShell wide>
      <Link to="/rooms" className="text-sm font-semibold underline-offset-4 hover:underline">
        ← All rooms
      </Link>

      <div className="mt-5 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Gallery photos={l.photos} fallbackColor={colorFor(l.id)} title={l.title} />

          <h1 className="mt-8 font-display text-[clamp(30px,4vw,44px)] leading-[1.08]">
            {l.title}
          </h1>
          <p className="mt-2 text-ink-soft">
            {l.locality}, {shortCity(l.city)}
            {l.status !== 'ACTIVE' && ` (${l.status === 'FILLED' ? 'filled' : 'archived'})`}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border-2 border-ink bg-ink sm:grid-cols-4">
            {[
              ['Rent', rupees(l.rent)],
              ['Deposit', l.deposit ? rupees(l.deposit) : 'None'],
              ['Flat', l.bhk],
              ['Available', formatDate(l.availableFrom)],
            ].map(([k, v]) => (
              <div key={k} className="bg-white p-4">
                <dt className="text-sm text-ink-soft">{k}</dt>
                <dd className="mt-1 font-display text-xl">{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-10 font-display text-2xl">About the room</h2>
          <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line">{l.description}</p>

          <h2 className="mt-10 font-display text-2xl">What's included</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip tone="solid">{FURNISHING_LABEL[l.furnishing]}</Chip>
            {l.amenities.map((a) => (
              <Chip key={a}>{a}</Chip>
            ))}
          </div>

          <ListingLocation listing={l} isOwner={isOwner} />
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="rounded-[24px] border-2 border-ink bg-white p-6">
            <div className="flex items-center gap-4">
              <Avatar
                name={l.owner.name}
                color={colorFor(l.owner.id)}
                size={60}
                verified={l.owner.isVerified}
                photoUrl={l.owner.profile?.photoUrl}
              />
              <div className="flex-1">
                <p className="font-display text-2xl">
                  {l.owner.name}
                  {l.owner.profile && `, ${l.owner.profile.age}`}
                </p>
                <p className="text-sm text-ink-soft">{l.owner.profile?.occupation}</p>
              </div>
              {l.fit != null && (
                <p className="font-display text-[40px] leading-none">
                  {l.fit}
                  <span className="text-xl">%</span>
                </p>
              )}
            </div>

            {isOwner ? (
              <div className="mt-6 space-y-2">
                <p className="text-sm font-semibold">This is your listing</p>
                <Link to={`/rooms/${l.id}/edit`} className={buttonClasses('primary', 'w-full')}>
                  Edit listing
                </Link>
                <button
                  onClick={() =>
                    update.mutate({ status: l.status === 'ACTIVE' ? 'FILLED' : 'ACTIVE' })
                  }
                  disabled={update.isPending}
                  className={buttonClasses('outline', 'w-full')}
                >
                  {l.status === 'ACTIVE' ? 'Mark as filled' : 'Make it active again'}
                </button>
                {confirmDelete ? (
                  <div className="rounded-xl border-2 border-tomato p-3 text-sm">
                    <p>Delete this listing for good?</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() =>
                          del.mutate(l.id, {
                            onSuccess: () => navigate('/rooms?tab=mine', { replace: true }),
                          })
                        }
                        className="rounded-pill border-2 border-ink bg-tomato-deep px-4 py-1.5 font-semibold text-paper"
                      >
                        {del.isPending ? 'Deleting…' : 'Delete'}
                      </button>
                      <button
                        onClick={() => setConfirmDelete(false)}
                        className={buttonClasses('ghost', 'px-3 py-1.5')}
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className={buttonClasses('ghost', 'w-full text-tomato-deep')}
                  >
                    Delete listing
                  </button>
                )}
              </div>
            ) : (
              <>
                <Link to="/discover" className={buttonClasses('primary', 'mt-6 w-full')}>
                  Like {l.owner.name.split(' ')[0]} on Discover to chat
                </Link>
                <button
                  onClick={() => setReporting(true)}
                  className={buttonClasses('ghost', 'mt-1 w-full text-sm')}
                >
                  Report this listing
                </button>
              </>
            )}
            {reporting && (
              <ReportDialog
                targetUserId={l.owner.id}
                targetName={l.owner.name.split(' ')[0] ?? l.owner.name}
                listingId={l.id}
                onClose={() => setReporting(false)}
                onBlocked={() => navigate('/rooms', { replace: true })}
              />
            )}
          </div>

          <div className="rounded-[20px] border-2 border-ink bg-sky/50 p-5 text-sm leading-relaxed">
            <p className="font-semibold">Before you pay anything</p>
            <p className="mt-1">
              Meet in person and see the flat first. FlatFit never asks for a deposit, and you
              shouldn't send one before visiting.
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

/**
 * Where the room is. Privacy rule (enforced by the server, not just here):
 * the owner and people they've matched with get the exact pin and street address;
 * everyone else gets a ~1 km circle and just the locality.
 */
function ListingLocation({ listing: l, isOwner }: { listing: Listing; isOwner: boolean }) {
  const hasPoint = l.latitude != null && l.longitude != null;
  if (!hasPoint && !l.addressLine) return null;
  return (
    <>
      <h2 className="mt-10 font-display text-2xl">Location</h2>
      {l.exactLocation && l.addressLine && (
        <p className="mt-3">
          {l.addressLine}, {l.locality}, {l.city}
          {l.pincode && ` ${l.pincode}`}
        </p>
      )}
      {hasPoint && (
        <div className="mt-4">
          <Suspense fallback={<MapFallback />}>
            <LocationView
              point={{ lat: l.latitude!, lng: l.longitude! }}
              exact={!!l.exactLocation}
            />
          </Suspense>
        </div>
      )}
      <p className="mt-3 text-sm text-ink-soft">
        {isOwner
          ? 'Only people you match with see the exact pin and address. Everyone else sees the rough area.'
          : l.exactLocation
            ? `You matched with ${l.owner.name.split(' ')[0]}, so you can see the exact spot.`
            : `This shows the rough area. Match with ${l.owner.name.split(' ')[0]} to see the exact address.`}
      </p>
    </>
  );
}

/* ─────────────────────────── Create / edit ─────────────────────────── */

const listingFormSchema = z.object({
  type: z.enum(['HAVE_ROOM', 'NEED_ROOM']),
  title: z.string().trim().min(8, 'Give the room a clear title (8+ characters)'),
  description: z
    .string()
    .trim()
    .min(20, 'Describe the room in at least 20 characters')
    .refine((v) => !findContactInfo(v), CONTACT_INFO_MESSAGE),
  locality: z.string().trim().min(2, 'Which area is it in?'),
  rent: z
    .string()
    .regex(/^\d+$/, 'Enter the rent in rupees')
    .refine((v) => Number(v) >= 1000, 'Rent looks too low'),
  deposit: z.string().regex(/^\d*$/, 'Enter a number'),
  bhk: z.enum(['1RK', '1BHK', '2BHK', '3BHK', '4BHK']),
  furnishing: z.enum(['FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']),
  availableFrom: z.string().min(1, 'Pick a date'),
  addressLine: z.string().trim().max(160, 'Keep it under 160 characters'),
  pincode: z
    .string()
    .trim()
    .regex(/^([1-9]\d{5})?$/, 'A PIN code is 6 digits, like 560001'),
});
type ListingFormValues = z.infer<typeof listingFormSchema>;

export function NewRoomPage() {
  const navigate = useNavigate();
  const { data: profile, isPending } = useMyProfile();
  const create = useCreateListing();
  // Wait for the profile, so the city starts as theirs
  if (isPending) return <AppShell>Loading…</AppShell>;
  return (
    <ListingForm
      title="Post a room"
      submitLabel="Publish room"
      defaultCity={profile?.city ?? ''}
      onSubmit={async (input) => {
        const listing = await create.mutateAsync(input);
        navigate(`/rooms/${listing.id}`, { replace: true });
      }}
    />
  );
}

export function EditRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: listing, isPending } = useListing(id);
  const update = useUpdateListing(id ?? '');
  if (isPending || !listing) return <AppShell>Loading…</AppShell>;
  return (
    <ListingForm
      title="Edit listing"
      submitLabel="Save changes"
      defaultCity={listing.city}
      initial={listing}
      onSubmit={async (input) => {
        await update.mutateAsync(input);
        navigate(`/rooms/${listing.id}`, { replace: true });
      }}
    />
  );
}

/** One form for both create (POST) and edit (PATCH). */
function ListingForm({
  title,
  submitLabel,
  defaultCity,
  initial,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  defaultCity: string;
  initial?: Listing;
  onSubmit: (input: ListingInput) => Promise<void>;
}) {
  const [amenities, setAmenities] = useState<string[]>(initial?.amenities ?? ['Wi-Fi']);
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [city, setCity] = useState(defaultCity);
  const [cityError, setCityError] = useState<string | undefined>();
  const [point, setPoint] = useState<LatLng | null>(
    initial?.latitude != null && initial.longitude != null
      ? { lat: initial.latitude, lng: initial.longitude }
      : null,
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      type: initial?.type ?? 'HAVE_ROOM',
      title: initial?.title ?? '',
      description: initial?.description ?? '',
      locality: initial?.locality ?? '',
      rent: initial ? String(initial.rent) : '',
      deposit: initial ? String(initial.deposit) : '',
      bhk: initial?.bhk ?? '2BHK',
      furnishing: initial?.furnishing ?? 'SEMI_FURNISHED',
      availableFrom: initial?.availableFrom.slice(0, 10) ?? '',
      addressLine: initial?.addressLine ?? '',
      pincode: initial?.pincode ?? '',
    },
  });

  const submit = handleSubmit(async (v) => {
    if (!city) {
      setCityError('Pick the city from the list');
      return;
    }
    // An old listing whose date has passed is simply "available now"
    const unchanged = initial && v.availableFrom === initial.availableFrom.slice(0, 10);
    let availableFrom = v.availableFrom;
    if (unchanged && v.availableFrom < dateLimits().min) availableFrom = dateLimits().min;
    const dateProblem = checkUpcoming(availableFrom);
    if (dateProblem) return setError('availableFrom', { message: dateProblem });
    try {
      await onSubmit({
        ...v,
        availableFrom,
        city,
        addressLine: v.addressLine || null,
        pincode: v.pincode || null,
        latitude: point?.lat ?? null,
        longitude: point?.lng ?? null,
        rent: Number(v.rent),
        deposit: Number(v.deposit || 0),
        amenities,
        photos,
      });
    } catch (err) {
      if (err instanceof ApiRequestError && err.details) {
        for (const [field, msgs] of Object.entries(err.details)) {
          setError(field as keyof ListingFormValues, { message: msgs[0] });
        }
      } else setError('root', { message: err instanceof Error ? err.message : 'Could not save' });
    }
  });

  const select = 'w-full rounded-xl border-2 border-ink bg-white px-4 py-3';

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <PageTitle title={title} sub="People see it next to how well they'd fit with you." />

        <form onSubmit={submit} className="mt-10 space-y-8" noValidate>
          {errors.root && (
            <p
              role="alert"
              className="rounded-xl border-2 border-tomato bg-tomato/10 px-4 py-3 text-sm font-semibold"
            >
              {errors.root.message}
            </p>
          )}

          <section className="space-y-5 rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">The basics</h2>
            <div>
              <label htmlFor="type" className="mb-1.5 block text-sm font-semibold">
                What are you posting?
              </label>
              <select id="type" className={select} {...register('type')}>
                <option value="HAVE_ROOM">I have a room to fill</option>
                <option value="NEED_ROOM">We're looking for a place together</option>
              </select>
            </div>
            <Field
              label="Title"
              placeholder="e.g. Sunny room in a 2BHK, 5 minutes from the metro"
              error={errors.title?.message}
              {...register('title')}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Locality or area"
                placeholder="e.g. Koramangala, Andheri West"
                error={errors.locality?.message}
                {...register('locality')}
              />
              <div>
                <label htmlFor="bhk" className="mb-1.5 block text-sm font-semibold">
                  Flat type
                </label>
                <select id="bhk" className={select} {...register('bhk')}>
                  {BHKS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </div>
              <Field
                label="Rent per month (₹)"
                inputMode="numeric"
                placeholder="e.g. 12000"
                error={errors.rent?.message}
                {...register('rent')}
              />
              <Field
                label="Deposit (₹)"
                inputMode="numeric"
                placeholder="e.g. 25000"
                error={errors.deposit?.message}
                {...register('deposit')}
              />
              <Field
                label="Available from"
                type="date"
                {...dateLimits()}
                error={errors.availableFrom?.message}
                {...register('availableFrom')}
              />
              <div>
                <label htmlFor="furnishing" className="mb-1.5 block text-sm font-semibold">
                  Furnishing
                </label>
                <select id="furnishing" className={select} {...register('furnishing')}>
                  {Object.entries(FURNISHING_LABEL).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-5 rounded-[24px] border-2 border-ink bg-white p-6">
            <div>
              <h2 className="font-display text-2xl">Location</h2>
              <p className="mt-1 text-sm text-ink-soft">
                A pin helps people judge their commute before they message you.
              </p>
            </div>
            <CityPicker
              value={city}
              onChange={(c) => {
                setCity(c);
                setCityError(undefined);
              }}
              error={cityError}
            />
            <Field
              label="Building and street (optional)"
              placeholder="e.g. Flat 302, Green Park Apartments, 4th Cross Road"
              autoComplete="street-address"
              error={errors.addressLine?.message}
              {...register('addressLine')}
            />
            <Field
              label="PIN code (optional)"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 560034"
              autoComplete="postal-code"
              error={errors.pincode?.message}
              {...register('pincode')}
            />
            <Suspense fallback={<MapFallback />}>
              <LocationPicker value={point} onChange={setPoint} city={city} />
            </Suspense>
          </section>

          <section className="space-y-4 rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">Photos</h2>
            <PhotoUploader photos={photos} onChange={setPhotos} />
          </section>

          <section className="space-y-5 rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">What's included</h2>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = amenities.includes(a);
                return (
                  <button
                    type="button"
                    key={a}
                    aria-pressed={on}
                    onClick={() => setAmenities((p) => (on ? p.filter((x) => x !== a) : [...p, a]))}
                    className={`rounded-pill border-2 border-ink px-4 py-1.5 text-sm font-semibold ${
                      on ? 'bg-mint' : 'bg-white hover:bg-paper'
                    }`}
                  >
                    {on ? '✓ ' : ''}
                    {a}
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-semibold">
                Describe the room
              </label>
              <textarea
                id="description"
                rows={5}
                className={`${select} ${errors.description ? 'border-tomato' : ''}`}
                placeholder="Natural light, storage, how far the nearest bus or metro is, who else lives here…"
                {...register('description')}
              />
              {errors.description && (
                <p className="mt-1.5 text-sm text-tomato-deep">{errors.description.message}</p>
              )}
            </div>
          </section>

          <div className="flex items-center justify-end gap-3">
            <Link to="/rooms" className={buttonClasses('ghost')}>
              Cancel
            </Link>
            <button disabled={isSubmitting} className={buttonClasses('primary')}>
              {isSubmitting ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

/** Big photo + thumbnails. Falls back to the illustration when there are no photos. */
function Gallery({
  photos,
  fallbackColor,
  title,
}: {
  photos: string[];
  fallbackColor: string;
  title: string;
}) {
  const [active, setActive] = useState(0);
  const current = photos[active] ?? photos[0];

  if (!current) {
    return (
      <div className="overflow-hidden rounded-[28px] border-2 border-ink">
        <RoomArt color={fallbackColor} className="aspect-[16/9] w-full" />
      </div>
    );
  }
  return (
    <div>
      <div className="overflow-hidden rounded-[28px] border-2 border-ink bg-paper-deep">
        <img
          src={cld(current, 1200, 675)}
          alt={`${title}, photo ${active + 1} of ${photos.length}`}
          className="aspect-[16/9] w-full object-cover"
        />
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((url, i) => (
            <li key={url} className="shrink-0">
              <button
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={`overflow-hidden rounded-xl border-2 ${i === active ? 'border-tomato' : 'border-ink'}`}
              >
                <img src={cld(url, 160, 110)} alt="" className="h-[55px] w-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

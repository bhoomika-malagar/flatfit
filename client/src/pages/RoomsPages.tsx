import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, PageTitle, RoomArt, ScoreBreakdown } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { getPerson, listings, rupees } from '@/mocks/data';
import { Field } from '@/components/ui/Field';
import { NotFoundPage } from './NotFoundPage';

type Sort = 'fit' | 'rent-asc' | 'rent-desc';

/** Browse rooms. Stage 3: GET /api/listings?city=&maxRent=&type=&sort=&page= */
export function RoomsPage() {
  const [type, setType] = useState<'ALL' | 'HAVE_ROOM' | 'NEED_ROOM'>('ALL');
  const [maxRent, setMaxRent] = useState(12000);
  const [sort, setSort] = useState<Sort>('fit');

  const results = useMemo(() => {
    const filtered = listings.filter(
      (l) => (type === 'ALL' || l.type === type) && l.rent <= maxRent,
    );
    return filtered.sort((a, b) => {
      if (sort === 'rent-asc') return a.rent - b.rent;
      if (sort === 'rent-desc') return b.rent - a.rent;
      return (getPerson(b.ownerId)?.score ?? 0) - (getPerson(a.ownerId)?.score ?? 0);
    });
  }, [type, maxRent, sort]);

  return (
    <AppShell wide>
      <PageTitle
        title="Rooms in Hubli"
        sub="Every room shows how well you'd fit with the person living there."
        action={
          <Link to="/rooms/new" className={buttonClasses('primary')}>
            Post a room
          </Link>
        }
      />

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-[20px] border-2 border-ink bg-white p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Listing type">
          {(
            [
              ['ALL', 'Everything'],
              ['HAVE_ROOM', 'Rooms available'],
              ['NEED_ROOM', 'People looking together'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setType(value)}
              aria-pressed={type === value}
              className={`rounded-pill border-2 border-ink px-4 py-1.5 text-sm font-semibold ${
                type === value ? 'bg-butter' : 'bg-white hover:bg-paper'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="ml-auto flex items-center gap-3 text-sm font-semibold">
          Up to {rupees(maxRent)}
          <input
            type="range"
            min={5000}
            max={15000}
            step={500}
            value={maxRent}
            onChange={(e) => setMaxRent(Number(e.target.value))}
            className="w-36 accent-tomato"
          />
        </label>

        <label className="flex items-center gap-2 text-sm font-semibold">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="rounded-xl border-2 border-ink bg-white px-3 py-1.5"
          >
            <option value="fit">Best fit first</option>
            <option value="rent-asc">Rent: low to high</option>
            <option value="rent-desc">Rent: high to low</option>
          </select>
        </label>
      </div>

      <p className="mt-6 text-sm text-ink-soft" aria-live="polite">
        {results.length} {results.length === 1 ? 'result' : 'results'}
      </p>

      {results.length === 0 ? (
        <div className="mt-4 rounded-[24px] border-[3px] border-dashed border-ink/40 px-8 py-14 text-center">
          <p className="font-display text-2xl">Nothing under {rupees(maxRent)} yet</p>
          <p className="mt-2 text-ink-soft">Raise your rent limit or show both listing types.</p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((l) => {
            const owner = getPerson(l.ownerId)!;
            return (
              <li key={l.id}>
                <Link
                  to={`/rooms/${l.id}`}
                  className="group block overflow-hidden rounded-[24px] border-2 border-ink bg-white transition-transform hover:-translate-y-1"
                >
                  <div className="relative border-b-2 border-ink">
                    <RoomArt color={l.color} className="aspect-[16/10] w-full" />
                    {l.boosted && (
                      <span className="absolute top-3 left-3 rounded-md border-2 border-ink bg-butter px-2 py-0.5 text-xs font-bold">
                        Featured
                      </span>
                    )}
                    <span className="absolute right-3 bottom-3 rounded-pill border-2 border-ink bg-white px-3 py-1 text-sm font-bold">
                      {owner.score}% fit
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="font-display text-2xl">
                      {rupees(l.rent)}
                      <span className="text-base text-ink-soft"> / month</span>
                    </p>
                    <h2 className="mt-1 font-semibold leading-snug group-hover:underline">
                      {l.title}
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      {l.bhk}, {l.furnishing.toLowerCase()}, from {l.availableFrom}
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-sm">
                      <Avatar name={owner.name} color={owner.color} size={28} />
                      {l.type === 'HAVE_ROOM'
                        ? `${owner.name} lives here`
                        : `Posted by ${owner.name}`}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}

/** Stage 3: GET /api/listings/:id */
export function RoomDetailPage() {
  const { id } = useParams();
  const listing = listings.find((l) => l.id === id);
  if (!listing) return <NotFoundPage />;
  const owner = getPerson(listing.ownerId)!;

  return (
    <AppShell wide>
      <Link to="/rooms" className="text-sm font-semibold underline-offset-4 hover:underline">
        ← All rooms
      </Link>

      <div className="mt-5 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-[28px] border-2 border-ink">
            <RoomArt color={listing.color} className="aspect-[16/9] w-full" />
          </div>

          <h1 className="mt-8 font-display text-[clamp(30px,4vw,44px)] leading-[1.08]">
            {listing.title}
          </h1>
          <p className="mt-2 text-ink-soft">
            {listing.locality}, {listing.city}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border-2 border-ink bg-ink sm:grid-cols-4">
            {[
              ['Rent', rupees(listing.rent)],
              ['Deposit', listing.deposit ? rupees(listing.deposit) : 'None'],
              ['Flat', listing.bhk],
              ['Available', listing.availableFrom],
            ].map(([k, v]) => (
              <div key={k} className="bg-white p-4">
                <dt className="text-sm text-ink-soft">{k}</dt>
                <dd className="mt-1 font-display text-xl">{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-10 font-display text-2xl">About the room</h2>
          <p className="mt-3 max-w-[65ch] leading-relaxed">{listing.description}</p>

          <h2 className="mt-10 font-display text-2xl">What's included</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip tone="solid">{listing.furnishing}</Chip>
            {listing.amenities.map((a) => (
              <Chip key={a}>{a}</Chip>
            ))}
          </div>
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="rounded-[24px] border-2 border-ink bg-white p-6">
            <div className="flex items-center gap-4">
              <Avatar name={owner.name} color={owner.color} size={60} verified={owner.verified} />
              <div className="flex-1">
                <p className="font-display text-2xl">
                  {owner.name}, {owner.age}
                </p>
                <p className="text-sm text-ink-soft">{owner.occupation}</p>
              </div>
              <p className="font-display text-[40px] leading-none">
                {owner.score}
                <span className="text-xl">%</span>
              </p>
            </div>
            <div className="mt-6 border-t-2 border-dashed border-ink/25 pt-5">
              <ScoreBreakdown lines={owner.breakdown} compact />
            </div>
            <Link to="/chat/c1" className={buttonClasses('primary', 'mt-6 w-full')}>
              Message {owner.name}
            </Link>
            <button className={buttonClasses('ghost', 'mt-1 w-full text-sm')}>
              Report this listing
            </button>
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

/** Stage 3: POST /api/listings (and PATCH for edit) */
export function NewRoomPage() {
  const navigate = useNavigate();
  const amenities = [
    'Wi-Fi',
    'Washing machine',
    'Fridge',
    'Geyser',
    'Balcony',
    'Lift',
    'Power backup',
    'Parking',
  ];
  const [picked, setPicked] = useState<string[]>(['Wi-Fi']);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <PageTitle
          title="Post a room"
          sub="People see this alongside how well they'd fit with you."
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate('/rooms/l1');
          }}
          className="mt-10 space-y-8"
        >
          <section className="space-y-5 rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">The basics</h2>
            <Field
              label="Title"
              name="title"
              placeholder="Sunny room in a 2BHK near Vidyanagar circle"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Locality" name="locality" placeholder="Vidyanagar" />
              <div>
                <label htmlFor="bhk" className="mb-1.5 block text-sm font-semibold">
                  Flat type
                </label>
                <select
                  id="bhk"
                  className="w-full rounded-xl border-2 border-ink bg-white px-4 py-3"
                >
                  <option>1RK</option>
                  <option>1BHK</option>
                  <option>2BHK</option>
                  <option>3BHK</option>
                </select>
              </div>
              <Field
                label="Rent per month (₹)"
                name="rent"
                type="number"
                inputMode="numeric"
                placeholder="9500"
              />
              <Field
                label="Deposit (₹)"
                name="deposit"
                type="number"
                inputMode="numeric"
                placeholder="30000"
              />
              <Field label="Available from" name="availableFrom" type="date" />
              <div>
                <label htmlFor="furnishing" className="mb-1.5 block text-sm font-semibold">
                  Furnishing
                </label>
                <select
                  id="furnishing"
                  className="w-full rounded-xl border-2 border-ink bg-white px-4 py-3"
                >
                  <option>Furnished</option>
                  <option>Semi-furnished</option>
                  <option>Unfurnished</option>
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-5 rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">What's included</h2>
            <div className="flex flex-wrap gap-2">
              {amenities.map((a) => {
                const on = picked.includes(a);
                return (
                  <button
                    type="button"
                    key={a}
                    aria-pressed={on}
                    onClick={() => setPicked((p) => (on ? p.filter((x) => x !== a) : [...p, a]))}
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
                className="w-full rounded-xl border-2 border-ink bg-white px-4 py-3"
                placeholder="Light, storage, distance to the bus stand, who else lives here…"
              />
            </div>
          </section>

          <section className="rounded-[24px] border-[3px] border-dashed border-ink/40 p-8 text-center">
            <p className="font-display text-xl">Add photos</p>
            <p className="mt-1 text-sm text-ink-soft">Up to 8 photos, JPG or PNG, 5 MB each</p>
            <button type="button" className={buttonClasses('outline', 'mt-4')}>
              Choose photos
            </button>
          </section>

          <div className="flex items-center justify-end gap-3">
            <Link to="/rooms" className={buttonClasses('ghost')}>
              Cancel
            </Link>
            <button className={buttonClasses('primary')}>Publish room</button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

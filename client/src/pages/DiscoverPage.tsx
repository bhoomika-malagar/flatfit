import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, ScoreBreakdown } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { people, me, rupees, type Person } from '@/mocks/data';

const SWIPE_THRESHOLD = 120; // px of drag needed to count as a swipe
const LIKES_YOU_BACK = new Set(['riya', 'ananya']); // Stage 4: decided by the server

type Decision = 'like' | 'pass';

/**
 * Discover: one candidate at a time, ranked by compatibility.
 * Drag the card, use the buttons, or press ← / → on the keyboard.
 */
export function DiscoverPage() {
  const deck = [...people].sort((a, b) => b.score - a.score);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<Decision | null>(null);
  const [matched, setMatched] = useState<Person | null>(null);
  const current = deck[index];

  const decide = useCallback(
    (d: Decision) => {
      if (!current || leaving) return;
      setLeaving(d);
      // Wait for the exit animation, then show the next card
      window.setTimeout(() => {
        if (d === 'like' && LIKES_YOU_BACK.has(current.id)) setMatched(current);
        setIndex((i) => i + 1);
        setLeaving(null);
      }, 260);
    },
    [current, leaving],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (matched) return;
      if (e.key === 'ArrowRight') decide('like');
      if (e.key === 'ArrowLeft') decide('pass');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide, matched]);

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-10">
        <Filters />

        <section aria-label="Suggested flatmates" className="mx-auto w-full max-w-xl">
          {current ? (
            <>
              <p className="mb-4 text-sm text-ink-soft">
                {deck.length - index} people in {me.city} fit your budget and move-in date
              </p>
              <div className="relative">
                {/* Peek of the next card underneath */}
                {deck[index + 1] && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 translate-y-3 scale-[0.97] rounded-[28px] border-2 border-ink"
                    style={{ background: deck[index + 1]!.color }}
                  />
                )}
                <SwipeCard key={current.id} person={current} leaving={leaving} onSwipe={decide} />
              </div>

              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  onClick={() => decide('pass')}
                  className="grid size-16 place-items-center rounded-full border-2 border-ink bg-white text-2xl transition-transform hover:-rotate-6 active:scale-95"
                  aria-label={`Pass on ${current.name}`}
                >
                  ✕
                </button>
                <button
                  onClick={() => decide('like')}
                  className="grid size-20 place-items-center rounded-full border-2 border-ink bg-tomato text-3xl text-paper shadow-[0_4px_0_var(--color-tomato-deep)] transition-transform hover:rotate-6 active:translate-y-1 active:shadow-none"
                  aria-label={`Like ${current.name}`}
                >
                  ♥
                </button>
              </div>
              <p className="mt-4 text-center text-sm text-ink-soft">
                Drag the card, or use ← and → on your keyboard
              </p>
            </>
          ) : (
            <EmptyDeck onReset={() => setIndex(0)} />
          )}
        </section>
      </div>

      {matched && <MatchDialog person={matched} onClose={() => setMatched(null)} />}
    </AppShell>
  );
}

function SwipeCard({
  person,
  leaving,
  onSwipe,
}: {
  person: Person;
  leaving: Decision | null;
  onSwipe: (d: Decision) => void;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    // Don't start a drag from links or buttons inside the card
    if ((e.target as HTMLElement).closest('a,button')) return;
    startX.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent<HTMLElement>) {
    if (dragging) setDx(e.clientX - startX.current);
  }
  function onPointerUp() {
    if (!dragging) return;
    setDragging(false);
    if (Math.abs(dx) > SWIPE_THRESHOLD) onSwipe(dx > 0 ? 'like' : 'pass');
    else setDx(0); // spring back
  }

  const x = leaving ? (leaving === 'like' ? 640 : -640) : dx;
  const hint = Math.min(1, Math.abs(dx) / SWIPE_THRESHOLD);

  return (
    <article
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="relative touch-pan-y rounded-[28px] border-2 border-ink bg-white p-6 select-none sm:p-8"
      style={{
        transform: `translateX(${x}px) rotate(${x / 22}deg)`,
        transition: dragging ? 'none' : 'transform 260ms cubic-bezier(.2,.8,.2,1)',
        cursor: dragging ? 'grabbing' : 'grab',
      }}
      aria-label={`${person.name}, ${person.score}% fit`}
    >
      {/* Stamps that fade in while dragging */}
      <span
        aria-hidden="true"
        className="absolute top-6 left-6 -rotate-12 rounded-lg border-[3px] border-tomato px-3 py-1 font-display text-2xl text-tomato"
        style={{ opacity: dx > 0 ? hint : leaving === 'like' ? 1 : 0 }}
      >
        Like
      </span>
      <span
        aria-hidden="true"
        className="absolute top-6 right-6 rotate-12 rounded-lg border-[3px] border-ink px-3 py-1 font-display text-2xl"
        style={{ opacity: dx < 0 ? hint : leaving === 'pass' ? 1 : 0 }}
      >
        Pass
      </span>

      <div className="flex items-start justify-between gap-4">
        <Avatar name={person.name} color={person.color} size={72} verified={person.verified} />
        <div className="text-right">
          <p className="font-display text-[60px] leading-none tabular-nums">
            {person.score}
            <span className="text-[30px]">%</span>
          </p>
          <p className="text-sm text-ink-soft">lifestyle fit</p>
        </div>
      </div>

      <h2 className="mt-5 font-display text-[34px] leading-tight">
        {person.name}, {person.age}
      </h2>
      <p className="text-ink-soft">
        {person.occupation}, {person.area}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip tone="solid">
          {rupees(person.budget[0])}–{rupees(person.budget[1])}
        </Chip>
        <Chip>Moving {person.moveIn}</Chip>
        {person.tags.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>

      <p className="mt-5 leading-relaxed">{person.bio}</p>

      <div className="mt-6 border-t-2 border-dashed border-ink/25 pt-5">
        <h3 className="mb-4 text-sm font-semibold">Why you match</h3>
        <ScoreBreakdown lines={person.breakdown} />
      </div>
    </article>
  );
}

function Filters() {
  return (
    <details
      open={window.matchMedia('(min-width: 1024px)').matches}
      className="group h-fit rounded-[24px] border-2 border-ink bg-white p-5 lg:sticky lg:top-24 lg:p-6"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-2xl lg:pointer-events-none">
        Filters
        <span
          aria-hidden="true"
          className="text-base transition-transform group-open:rotate-180 lg:hidden"
        >
          ▾
        </span>
      </summary>
      <div className="mt-5 space-y-5 text-sm">
        <div>
          <p className="mb-2 font-semibold">Looking for</p>
          <div className="flex flex-wrap gap-2">
            {['Anyone', 'Has a room', 'Looking together'].map((o, i) => (
              <button
                key={o}
                className={`rounded-pill border-2 border-ink px-3 py-1 font-semibold ${i === 0 ? 'bg-butter' : 'bg-white hover:bg-paper'}`}
                aria-pressed={i === 0}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="budget" className="mb-2 block font-semibold">
            Max rent: ₹12,000
          </label>
          <input
            id="budget"
            type="range"
            min={4000}
            max={20000}
            step={500}
            defaultValue={12000}
            className="w-full accent-tomato"
          />
        </div>
        <div>
          <label htmlFor="area" className="mb-2 block font-semibold">
            Area
          </label>
          <select id="area" className="w-full rounded-xl border-2 border-ink bg-white px-3 py-2">
            <option>Anywhere in Hubli</option>
            <option>Vidyanagar</option>
            <option>Gokul Road</option>
            <option>Deshpande Nagar</option>
          </select>
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" defaultChecked className="size-4 accent-cobalt" /> Verified people
          only
        </label>
      </div>
    </details>
  );
}

function MatchDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
    >
      <div
        className="w-full max-w-md rounded-[28px] border-2 border-ink bg-butter p-8 text-center"
        style={{ animation: 'row-in 280ms ease-out' }}
      >
        <div className="flex justify-center -space-x-4">
          <Avatar name={me.name} color="var(--color-paper)" size={84} />
          <Avatar name={person.name} color={person.color} size={84} />
        </div>
        <h2 id="match-title" className="mt-6 font-display text-[40px] leading-none">
          It's a match
        </h2>
        <p className="mt-3">
          You and {person.name} both liked each other, with a {person.score}% lifestyle fit. Say hi
          and ask about the things worth talking about.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link to="/chat/c1" className={buttonClasses('primary')}>
            Message {person.name}
          </Link>
          <button ref={closeRef} onClick={onClose} className={buttonClasses('ghost')}>
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyDeck({ onReset }: { onReset: () => void }) {
  return (
    <div className="rounded-[28px] border-[3px] border-dashed border-ink/40 px-8 py-16 text-center">
      <h2 className="font-display text-3xl">You've seen everyone for now</h2>
      <p className="mx-auto mt-3 max-w-[40ch] text-ink-soft">
        Widen your budget or area to see more people, or check back tomorrow. New people join every
        day.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/matches" className={buttonClasses('primary')}>
          See my matches
        </Link>
        <button onClick={onReset} className={buttonClasses('outline')}>
          Start over
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, ScoreBreakdown } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { ApiRequestError } from '@/lib/api';
import { colorFor, formatDate, rupees, STAY_CHIP } from '@/lib/profile';
import { activeLabel } from '@/lib/dates';
import { useAuthStore } from '@/store/auth';
import { ReportDialog } from '@/components/safety/ReportDialog';
import {
  matchKeys,
  useCandidates,
  useSwipe,
  type Candidate,
  type SwipeResult,
} from '@/hooks/useMatching';

const SWIPE_THRESHOLD = 120; // px of drag needed to count as a swipe
type Decision = 'LIKE' | 'PASS';
type LookingFor = 'ANY' | 'HAVE_ROOM' | 'NEED_ROOM';

/**
 * Discover: one person at a time, ranked by compatibility.
 * Drag the card, use the buttons, or press ← / → on the keyboard.
 */
export function DiscoverPage() {
  const qc = useQueryClient();
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const { data, isPending, error } = useCandidates(verifiedOnly);
  const swipe = useSwipe();
  const [lookingFor, setLookingFor] = useState<LookingFor>('ANY');
  const [decided, setDecided] = useState<Set<string>>(new Set());
  const [leaving, setLeaving] = useState<Decision | null>(null);
  const [reporting, setReporting] = useState<{ userId: string; name: string } | null>(null);
  const [matched, setMatched] = useState<Extract<SwipeResult, { matched: true }>['match'] | null>(
    null,
  );

  // "Verified only" runs on the server; this quick filter runs on the ranked list
  const deck = (data ?? []).filter(
    (c) =>
      !decided.has(c.profile.userId) && (lookingFor === 'ANY' || c.profile.intent === lookingFor),
  );
  const current = deck[0];

  function decide(action: Decision) {
    if (!current || leaving) return;
    setLeaving(action);
    // Optimistic UI: the card leaves immediately; the request runs in the background
    swipe.mutate(
      { toUserId: current.profile.userId, action },
      { onSuccess: (r) => r.matched && setMatched(r.match) },
    );
    window.setTimeout(() => {
      setDecided((d) => new Set(d).add(current.profile.userId));
      setLeaving(null);
    }, 260);
  }

  // Keyboard shortcuts. The listener is added once and always calls the LATEST decide()
  // through a ref, so it never uses stale state.
  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (document.querySelector('[role=dialog]')) return;
      if (e.key === 'ArrowRight') decideRef.current('LIKE');
      if (e.key === 'ArrowLeft') decideRef.current('PASS');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (error instanceof ApiRequestError && error.code === 'PROFILE_REQUIRED') {
    return (
      <AppShell>
        <Empty
          title="First, how do you live?"
          body="Take the three-minute lifestyle quiz and we'll rank people by how well you'd live together."
          action={
            <Link to="/onboarding" className={buttonClasses('primary')}>
              Take the quiz
            </Link>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-10">
        <aside className="h-fit space-y-5 rounded-[24px] border-2 border-ink bg-white p-5 text-sm lg:sticky lg:top-24 lg:p-6">
          <h2 className="font-display text-2xl">Filters</h2>
          <div>
            <p className="mb-2 font-semibold">Show people who</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['ANY', 'Anyone'],
                  ['HAVE_ROOM', 'Have a room'],
                  ['NEED_ROOM', 'Are looking too'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setLookingFor(value)}
                  aria-pressed={lookingFor === value}
                  className={`rounded-pill border-2 border-ink px-3 py-1 font-semibold ${
                    lookingFor === value ? 'bg-butter' : 'bg-white hover:bg-paper'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="size-4 accent-cobalt"
            />
            Verified people only
          </label>
          <p className="border-t-2 border-dashed border-ink/20 pt-4 text-ink-soft">
            Everyone here is in your city, fits your budget and moves in around the same time.{' '}
            <Link to="/profile" className="font-semibold text-ink underline">
              Change those in your profile
            </Link>
            .
          </p>
        </aside>

        <section aria-label="Suggested flatmates" className="mx-auto w-full max-w-xl">
          {isPending ? (
            <p className="text-ink-soft">Finding people who live like you…</p>
          ) : error ? (
            <Empty
              title="Couldn't load people"
              body="Check your connection and refresh the page."
            />
          ) : current ? (
            <>
              <p className="mb-4 text-sm text-ink-soft">
                {deck.length} {deck.length === 1 ? 'person' : 'people'} to look through, best fit
                first
              </p>
              <div className="relative">
                {deck[1] && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 translate-y-3 scale-[0.97] rounded-[28px] border-2 border-ink"
                    style={{ background: colorFor(deck[1].profile.userId) }}
                  />
                )}
                <SwipeCard
                  key={current.profile.userId}
                  candidate={current}
                  leaving={leaving}
                  onSwipe={decide}
                  onReport={setReporting}
                />
              </div>

              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  onClick={() => decide('PASS')}
                  className="grid size-16 place-items-center rounded-full border-2 border-ink bg-white text-2xl transition-transform hover:-rotate-6 active:scale-95"
                  aria-label={`Pass on ${current.profile.name}`}
                >
                  ✕
                </button>
                <button
                  onClick={() => decide('LIKE')}
                  className="grid size-20 place-items-center rounded-full border-2 border-ink bg-tomato text-3xl text-paper shadow-[0_4px_0_var(--color-tomato-deep)] transition-transform hover:rotate-6 active:translate-y-1 active:shadow-none"
                  aria-label={`Like ${current.profile.name}`}
                >
                  ♥
                </button>
              </div>
              <p className="mt-4 text-center text-sm text-ink-soft">
                Drag the card, or use ← and → on your keyboard
              </p>
            </>
          ) : (
            <Empty
              title="You've seen everyone for now"
              body="New people join every day. You can also widen your budget or move-in date in your profile."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/matches" className={buttonClasses('primary')}>
                    See my matches
                  </Link>
                  <button
                    onClick={() => {
                      setDecided(new Set());
                      void qc.invalidateQueries({ queryKey: matchKeys.candidates });
                    }}
                    className={buttonClasses('outline')}
                  >
                    Check for new people
                  </button>
                </div>
              }
            />
          )}
        </section>
      </div>

      {matched && <MatchDialog match={matched} onClose={() => setMatched(null)} />}
      {reporting && (
        <ReportDialog
          targetUserId={reporting.userId}
          targetName={reporting.name}
          onClose={() => setReporting(null)}
          onBlocked={() => setReporting(null)}
        />
      )}
    </AppShell>
  );
}

function SwipeCard({
  candidate,
  leaving,
  onSwipe,
  onReport,
}: {
  candidate: Candidate;
  leaving: Decision | null;
  onSwipe: (d: Decision) => void;
  onReport: (who: { userId: string; name: string }) => void;
}) {
  const { profile: p, score, breakdown } = candidate;
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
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
    if (Math.abs(dx) > SWIPE_THRESHOLD) onSwipe(dx > 0 ? 'LIKE' : 'PASS');
    else setDx(0);
  }

  const x = leaving ? (leaving === 'LIKE' ? 640 : -640) : dx;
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
      aria-label={`${p.name}, ${score}% fit`}
    >
      <span
        aria-hidden="true"
        className="absolute top-6 left-6 -rotate-12 rounded-lg border-[3px] border-tomato px-3 py-1 font-display text-2xl text-tomato"
        style={{ opacity: dx > 0 ? hint : leaving === 'LIKE' ? 1 : 0 }}
      >
        Like
      </span>
      <span
        aria-hidden="true"
        className="absolute top-6 right-6 rotate-12 rounded-lg border-[3px] border-ink px-3 py-1 font-display text-2xl"
        style={{ opacity: dx < 0 ? hint : leaving === 'PASS' ? 1 : 0 }}
      >
        Pass
      </span>

      <div className="flex items-start justify-between gap-4">
        <Avatar
          name={p.name}
          color={colorFor(p.userId)}
          size={72}
          verified={p.isVerified}
          photoUrl={p.photoUrl}
        />
        <div className="text-right">
          <p className="font-display text-[60px] leading-none tabular-nums">
            {score}
            <span className="text-[30px]">%</span>
          </p>
          <p className="text-sm text-ink-soft">lifestyle fit</p>
        </div>
      </div>

      <h2 className="mt-5 font-display text-[34px] leading-tight">
        {p.name.split(' ')[0]}, {p.age}
      </h2>
      <p className="text-ink-soft">
        {p.occupation}
        {p.areas[0] && `, ${p.areas[0]}`}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip tone="solid">
          {rupees(p.budgetMin)}–{rupees(p.budgetMax)}
        </Chip>
        <Chip>Moving {formatDate(p.moveInDate)}</Chip>
        <Chip>{STAY_CHIP[p.stayLength]}</Chip>
        <Chip>{p.intent === 'HAVE_ROOM' ? 'Has a room' : 'Looking too'}</Chip>
        {p.lastActiveAt && <Chip>{activeLabel(p.lastActiveAt)}</Chip>}
      </div>

      {p.bio && <p className="mt-5 leading-relaxed">{p.bio}</p>}

      <div className="mt-6 border-t-2 border-dashed border-ink/25 pt-5">
        <h3 className="mb-4 text-sm font-semibold">Why you match</h3>
        <ScoreBreakdown lines={breakdown} />
      </div>

      <button
        onClick={() => onReport({ userId: p.userId, name: p.name.split(' ')[0] ?? p.name })}
        className="mt-5 text-sm font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline"
      >
        Report {p.name.split(' ')[0]}
      </button>
    </article>
  );
}

function MatchDialog({
  match,
  onClose,
}: {
  match: Extract<SwipeResult, { matched: true }>['match'];
  onClose: () => void;
}) {
  const me = useAuthStore((s) => s.user)!;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const first = match.other.name.split(' ')[0];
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
          <Avatar
            name={match.other.name}
            color={colorFor(match.other.userId)}
            size={84}
            photoUrl={match.other.photoUrl}
          />
        </div>
        <h2 id="match-title" className="mt-6 font-display text-[40px] leading-none">
          It's a match
        </h2>
        <p className="mt-3">
          You and {first} both liked each other, with a {match.score}% lifestyle fit.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link to="/matches" className={buttonClasses('primary')}>
            See your matches
          </Link>
          <button ref={closeRef} onClick={onClose} className={buttonClasses('ghost')}>
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-[28px] border-[3px] border-dashed border-ink/40 px-8 py-16 text-center">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mx-auto mt-3 mb-7 max-w-[42ch] text-ink-soft">{body}</p>
      {action}
    </div>
  );
}

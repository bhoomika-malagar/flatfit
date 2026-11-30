import { useState } from 'react';
import { Link } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, PageTitle, ScoreBreakdown } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { FLATS } from '@/lib/flats';
import { colorFor, formatDate, rupees, STAY_CHIP } from '@/lib/profile';
import {
  useLikedMe,
  useMatches,
  useSwipe,
  useUnmatch,
  type Like,
  type Match,
} from '@/hooks/useMatching';

/** People who liked you back. GET /api/matches, DELETE /api/matches/:id */
export function MatchesPage() {
  const { data: matches, isPending, isError } = useMatches();

  return (
    <AppShell>
      <PageTitle
        title="Your matches"
        sub="People who liked you back. Open one to see exactly where you fit and what to talk about."
      />

      <LikedYou />

      {isPending ? (
        <p className="mt-10 text-ink-soft">Loading your matches…</p>
      ) : isError ? (
        <p className="mt-10">Couldn't load your matches. Refresh to try again.</p>
      ) : matches.length === 0 ? (
        <div className="mt-10 rounded-[28px] border-[3px] border-dashed border-ink/40 px-8 py-16 text-center">
          <p className="font-display text-3xl">No matches yet</p>
          <p className="mx-auto mt-3 max-w-[42ch] text-ink-soft">
            When someone you liked likes you back, they'll show up here.
          </p>
          <Link to="/discover" className={buttonClasses('primary', 'mt-7')}>
            Start discovering
          </Link>
        </div>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function MatchCard({ match: m }: { match: Match }) {
  const unmatch = useUnmatch();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const p = m.other;
  const toTalk = m.breakdown.filter((l) => !l.fits);

  return (
    <li className="flex flex-col rounded-[24px] border-2 border-ink bg-white">
      <div
        className="flex items-center justify-between rounded-t-[22px] border-b-2 border-ink px-5 py-4"
        style={{ background: colorFor(p.userId) }}
      >
        <Avatar
          name={p.name}
          color="var(--color-white)"
          size={56}
          verified={p.isVerified}
          photoUrl={p.photoUrl}
        />
        <p className="font-display text-[40px] leading-none tabular-nums">
          {m.score}
          <span className="text-xl">%</span>
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-2xl">
          {p.name}, {p.age}
        </h2>
        <p className="text-sm text-ink-soft">{p.occupation}</p>
        <p className="mt-1 text-sm text-ink-soft">
          {rupees(p.budgetMin)}–{rupees(p.budgetMax)}, moving {formatDate(p.moveInDate)},{' '}
          {STAY_CHIP[p.stayLength].toLowerCase()}
        </p>

        {/* One segment per FLATS dimension; width = its share of the score */}
        <div
          className="mt-4 flex h-3 overflow-hidden rounded-pill border-2 border-ink"
          aria-hidden="true"
        >
          {m.breakdown.map((l) => (
            <span
              key={l.dimension}
              style={{ flex: l.score, background: FLATS[l.dimension].color }}
            />
          ))}
        </div>

        <p className="mt-4 text-sm">
          {toTalk.length === 0
            ? 'No obvious clashes. Nice.'
            : `Talk about: ${toTalk.map((l) => FLATS[l.dimension].name.toLowerCase()).join(', ')}`}
        </p>

        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-3 self-start text-sm font-semibold underline underline-offset-4"
        >
          {open ? 'Hide details' : 'Why you match'}
        </button>
        {open && (
          <div className="mt-4">
            <ScoreBreakdown lines={m.breakdown} compact />
          </div>
        )}

        <div className="mt-auto flex gap-2 pt-5">
          <Link to={`/chat/${m.id}`} className={buttonClasses('primary', 'flex-1 px-4 py-2.5')}>
            {m.unread > 0 ? `Chat (${m.unread} new)` : m.lastMessage ? 'Open chat' : 'Say hi'}
          </Link>
          {confirm ? (
            <button
              onClick={() => unmatch.mutate(m.id)}
              className="rounded-pill border-2 border-ink bg-tomato-deep px-4 py-2.5 text-sm font-semibold text-paper"
            >
              Confirm
            </button>
          ) : (
            <button
              onClick={() => setConfirm(true)}
              className={buttonClasses('outline', 'px-4 py-2.5')}
              aria-label={`Unmatch ${p.name}`}
            >
              Unmatch
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * "Liked you": like Instagram's message requests, except nobody can message
 * until it's mutual. Like back to match (and chat), or pass to hide them.
 */
function LikedYou() {
  const { data: likes } = useLikedMe();
  // Cards you just matched with stay on screen (showing "Say hi") until you leave the page,
  // even though the refreshed list no longer includes them
  const [matched, setMatched] = useState<{ like: Like; matchId: string }[]>([]);
  const shown = [
    ...matched.map((m) => ({ like: m.like, matchId: m.matchId })),
    ...(likes ?? [])
      .filter((l) => !matched.some((m) => m.like.profile.userId === l.profile.userId))
      .map((like) => ({ like, matchId: null })),
  ];
  if (!shown.length) return null;
  const waiting = shown.filter((x) => !x.matchId).length;
  return (
    <section aria-labelledby="liked-you" className="mt-10">
      <h2 id="liked-you" className="font-display text-3xl">
        Liked you{' '}
        {waiting > 0 && (
          <span className="align-middle text-base font-semibold text-ink-soft">
            ({waiting} waiting)
          </span>
        )}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Like them back to match and start chatting. They aren&rsquo;t told if you pass.
      </p>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ like, matchId }) => (
          <LikeCard
            key={like.profile.userId}
            like={like}
            matchId={matchId}
            onMatched={(id) => setMatched((m) => [...m, { like, matchId: id }])}
          />
        ))}
      </ul>
      <hr className="mt-10 border-t-2 border-dashed border-ink/30" />
    </section>
  );
}

function LikeCard({
  like: l,
  matchId,
  onMatched,
}: {
  like: Like;
  matchId: string | null;
  onMatched: (matchId: string) => void;
}) {
  const swipe = useSwipe();
  const [open, setOpen] = useState(false);
  const p = l.profile;

  const answer = (action: 'LIKE' | 'PASS') =>
    swipe.mutate(
      { toUserId: p.userId, action },
      { onSuccess: (r) => r.matched && onMatched(r.match.id) },
    );

  return (
    <li className="flex flex-col rounded-[24px] border-2 border-ink bg-white">
      <div
        className="flex items-center justify-between rounded-t-[22px] border-b-2 border-ink px-5 py-4"
        style={{ background: colorFor(p.userId) }}
      >
        <Avatar
          name={p.name}
          color="var(--color-white)"
          size={56}
          verified={p.isVerified}
          photoUrl={p.photoUrl}
        />
        <p className="font-display text-[40px] leading-none tabular-nums">
          {l.score}
          <span className="text-xl">%</span>
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl">
          {p.name}, {p.age}
        </h3>
        <p className="text-sm text-ink-soft">{p.occupation}</p>
        <p className="mt-1 text-sm text-ink-soft">
          {rupees(p.budgetMin)}–{rupees(p.budgetMax)}, moving {formatDate(p.moveInDate)},{' '}
          {STAY_CHIP[p.stayLength].toLowerCase()}
        </p>
        {p.bio && <p className="mt-3 text-sm">{p.bio}</p>}

        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-3 self-start text-sm font-semibold underline underline-offset-4"
        >
          {open ? 'Hide details' : 'How you fit'}
        </button>
        {open && (
          <div className="mt-4">
            <ScoreBreakdown lines={l.breakdown} compact />
          </div>
        )}

        <div className="mt-auto pt-5">
          {matchId ? (
            <div role="status">
              <p className="font-display text-xl">It&rsquo;s a match!</p>
              <Link
                to={`/chat/${matchId}`}
                className={buttonClasses('primary', 'mt-3 w-full px-4 py-2.5')}
              >
                Say hi to {p.name.split(' ')[0]}
              </Link>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => answer('LIKE')}
                disabled={swipe.isPending}
                className={buttonClasses('primary', 'flex-1 px-4 py-2.5')}
              >
                Like back
              </button>
              <button
                onClick={() => answer('PASS')}
                disabled={swipe.isPending}
                className={buttonClasses('outline', 'px-4 py-2.5')}
                aria-label={`Pass on ${p.name}`}
              >
                Pass
              </button>
            </div>
          )}
          {swipe.isError && (
            <p role="alert" className="mt-2 text-sm font-semibold text-tomato-deep">
              {swipe.error.message}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

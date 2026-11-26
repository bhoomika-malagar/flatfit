import { Link } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, PageTitle } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { FLATS } from '@/lib/flats';
import { conversations, people } from '@/mocks/data';

/** Mutual likes. Stage 4: GET /api/matches */
export function MatchesPage() {
  const matches = people.filter((p) => ['riya', 'ananya', 'meera'].includes(p.id));

  return (
    <AppShell>
      <PageTitle
        title="Your matches"
        sub="People who liked you back. Open a match to see the full breakdown or start a chat."
      />

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((p) => {
          const convo = conversations.find((c) => c.personId === p.id);
          const toTalk = p.breakdown.filter((l) => !l.fits);
          return (
            <li key={p.id} className="flex flex-col rounded-[24px] border-2 border-ink bg-white">
              <div
                className="flex items-center justify-between rounded-t-[22px] border-b-2 border-ink px-5 py-4"
                style={{ background: p.color }}
              >
                <Avatar name={p.name} color="var(--color-white)" size={56} verified={p.verified} />
                <p className="font-display text-[40px] leading-none tabular-nums">
                  {p.score}
                  <span className="text-xl">%</span>
                </p>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-2xl">
                  {p.name}, {p.age}
                </h2>
                <p className="text-sm text-ink-soft">
                  {p.occupation}, {p.area}
                </p>

                {/* Mini FLATS bar: one segment per dimension, width = its share of the score */}
                <div
                  className="mt-4 flex h-3 overflow-hidden rounded-pill border-2 border-ink"
                  aria-hidden="true"
                >
                  {p.breakdown.map((l) => (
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

                <div className="mt-auto flex gap-2 pt-5">
                  <Link
                    to={convo ? `/chat/${convo.id}` : '/chat'}
                    className={buttonClasses('primary', 'flex-1 px-4 py-2.5')}
                  >
                    {convo ? 'Open chat' : 'Say hi'}
                  </Link>
                  <button
                    className={buttonClasses('outline', 'px-4 py-2.5')}
                    aria-label={`Unmatch ${p.name}`}
                  >
                    Unmatch
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}

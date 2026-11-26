import { Link } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, VerifiedTick } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { FLATS, type FlatsKey } from '@/lib/flats';
import { me, rupees } from '@/mocks/data';
import { useAuthStore } from '@/store/auth';
import { useLogout } from '@/hooks/useAuth';

/** Your own profile. Stage 2: GET/PATCH /api/profiles/me */
export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const name = user?.name ?? me.name;
  const logout = useLogout();

  const answers: { key: FlatsKey; value: string }[] = [
    { key: 'food', value: me.prefs.food },
    { key: 'lights', value: `Sleeps ${me.prefs.sleep}` },
    { key: 'air', value: `Smoking: ${me.prefs.smoking.toLowerCase()}` },
    { key: 'tidiness', value: `Tidiness ${me.prefs.cleanliness} out of 5, dishes the same night` },
    { key: 'social', value: `Guests rarely, ${me.prefs.pets.toLowerCase()}` },
  ];

  return (
    <AppShell>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="h-fit rounded-[28px] border-2 border-ink bg-white">
          <div className="grid-paper rounded-t-[26px] border-b-2 border-ink bg-butter/60 px-6 pt-8 pb-6">
            <Avatar
              name={name}
              color={me.color}
              size={96}
              verified={user?.isVerified ?? me.verified}
            />
            <h1 className="mt-5 font-display text-[40px] leading-none">{name}</h1>
            <p className="mt-2 text-ink-soft">{user?.email ?? me.occupation}</p>
          </div>
          <div className="space-y-5 p-6">
            <p className="leading-relaxed">{me.bio}</p>
            <div className="flex flex-wrap gap-2">
              <Chip tone="solid">
                {rupees(me.budget[0])}–{rupees(me.budget[1])}
              </Chip>
              <Chip>Moving {me.moveIn}</Chip>
              {me.areas.map((a) => (
                <Chip key={a}>{a}</Chip>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button className={buttonClasses('primary', 'flex-1')}>Edit profile</button>
              <Link to="/onboarding" className={buttonClasses('outline')}>
                Retake quiz
              </Link>
            </div>
          </div>
        </section>

        <div className="space-y-8">
          <section>
            <h2 className="font-display text-3xl">How you live</h2>
            <p className="mt-1 text-ink-soft">
              This is what other people see, and what your matches are scored on.
            </p>
            <ul className="mt-5 grid gap-3">
              {answers.map(({ key, value }) => (
                <li
                  key={key}
                  className="flex items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-ink text-2xl font-black"
                    style={{
                      background: FLATS[key].color,
                      color: FLATS[key].ink,
                      fontStretch: '125%',
                    }}
                  >
                    {FLATS[key].letter}
                  </span>
                  <span>
                    <span className="block text-sm text-ink-soft">{FLATS[key].name}</span>
                    <span className="font-semibold">{value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-wrap items-center gap-4 rounded-[24px] border-2 border-ink bg-sky/40 p-6">
            <VerifiedTick className="size-10" />
            <div className="flex-1">
              <h2 className="font-display text-2xl">You're verified</h2>
              <p className="text-sm text-ink-soft">
                Your college ID was checked on 12 November. We only keep that you're verified, never
                the ID itself.
              </p>
            </div>
          </section>

          <section className="rounded-[24px] border-2 border-ink bg-white p-6">
            <h2 className="font-display text-2xl">Account</h2>
            <ul className="mt-4 divide-y divide-ink/15 text-[15px]">
              {['Change password', 'Notification settings', 'Blocked people'].map((item) => (
                <li key={item}>
                  <button className="w-full py-3 text-left font-semibold hover:underline">
                    {item}
                  </button>
                </li>
              ))}
              <li>
                <button
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  className="w-full py-3 text-left font-semibold hover:underline"
                >
                  {logout.isPending ? 'Logging out…' : 'Log out'}
                </button>
              </li>
              <li>
                <button className="w-full py-3 text-left font-semibold text-tomato-deep hover:underline">
                  Delete my account
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Logo } from '../layout/SiteHeader';
import { Avatar } from './bits';
import { useLikedMe, useMatches } from '@/hooks/useMatching';
import { useMyProfile } from '@/hooks/useProfile';
import { colorFor } from '@/lib/profile';
import { useAuthStore } from '@/store/auth';

const nav = [
  {
    to: '/discover',
    label: 'Discover',
    icon: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7Z',
  },
  {
    to: '/matches',
    label: 'Matches',
    icon: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
  },
  { to: '/chat', label: 'Chats', icon: 'M4 5h16v11H9l-5 4Z' },
  { to: '/rooms', label: 'Rooms', icon: 'M3 11l9-7 9 7v9H3Z M9 20v-6h6v6' },
];

/** Layout for every signed-in screen: ruled top bar on desktop, tab bar on mobile. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const user = useAuthStore((s) => s.user);
  const { data: matches } = useMatches();
  const { data: myProfile } = useMyProfile();
  const unread = matches?.reduce((n, m) => n + m.unread, 0) ?? 0;
  const { data: likes } = useLikedMe();
  const waiting = likes?.length ?? 0;
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper">
        <div className="mx-auto flex max-w-7xl items-stretch">
          <Link to="/discover" className="flex items-center gap-2 border-r-2 border-ink px-5 py-3">
            <Logo size={30} />
            <span className="font-display text-2xl leading-none">FlatFit</span>
          </Link>

          <nav aria-label="Main" className="hidden flex-1 md:flex">
            {[
              ...nav,
              ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Admin', icon: '' }] : []),
            ].map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 border-r-2 border-ink px-5 text-[15px] font-semibold transition-colors ${
                    isActive ? 'bg-butter' : 'hover:bg-paper-deep'
                  }`
                }
              >
                {n.label}
                {n.to === '/chat' && unread > 0 && <Badge n={unread} />}
                {n.to === '/matches' && waiting > 0 && (
                  <Badge n={waiting} label="waiting for you" />
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 px-3">
            <NavLink
              to="/profile"
              aria-label="Your profile"
              className="rounded-full p-1 hover:bg-paper-deep"
            >
              <Avatar
                name={user?.name ?? '?'}
                color={colorFor(user?.id ?? '')}
                size={38}
                verified={user?.isVerified}
                photoUrl={myProfile?.photoUrl}
              />
            </NavLink>
          </div>
        </div>
      </header>

      {user?.isDemo && (
        <p className="border-b-2 border-ink bg-butter px-5 py-2.5 text-center text-sm">
          You&rsquo;re in the shared demo account. Everyone here is a sample person, and some
          settings are locked.{' '}
          <Link to="/signup" className="font-semibold underline underline-offset-4">
            Create your own account
          </Link>{' '}
          to meet real people.
        </p>
      )}

      <main className={`mx-auto px-5 py-8 md:py-12 ${wide ? 'max-w-7xl' : 'max-w-6xl'}`}>
        {children}
      </main>

      {/* Mobile tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t-2 border-ink bg-paper md:hidden"
      >
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 py-2.5 text-[12px] font-semibold ${
                isActive ? 'bg-butter' : ''
              }`
            }
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={n.icon} />
            </svg>
            {n.label}
            {n.to === '/chat' && unread > 0 && (
              <span className="absolute top-1.5 right-[calc(50%-20px)]">
                <Badge n={unread} />
              </span>
            )}
            {n.to === '/matches' && waiting > 0 && (
              <span className="absolute top-1.5 right-[calc(50%-20px)]">
                <Badge n={waiting} label="waiting for you" />
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function Badge({ n, label = 'unread' }: { n: number; label?: string }) {
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-pill border-2 border-ink bg-tomato px-1 text-[11px] font-bold text-paper">
      {n}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

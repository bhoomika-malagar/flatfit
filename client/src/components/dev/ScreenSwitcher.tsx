import { useState } from 'react';
import { Link, useLocation } from 'react-router';

const screens = [
  ['/', 'Landing page'],
  ['/signup', 'Sign up'],
  ['/login', 'Log in'],
  ['/onboarding', 'Lifestyle quiz'],
  ['/discover', 'Discover (swipe)'],
  ['/matches', 'Matches'],
  ['/chat/c1', 'Chat'],
  ['/rooms', 'Rooms'],
  ['/rooms/l1', 'Room details'],
  ['/rooms/new', 'Post a room'],
  ['/profile', 'Profile'],
  ['/admin', 'Admin'],
] as const;

/** Preview-only menu for jumping between screens. Enabled with VITE_SCREEN_SWITCHER=true. */
export function ScreenSwitcher() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="fixed right-4 bottom-24 z-40 md:bottom-4">
      {open && (
        <nav
          aria-label="All screens"
          className="mb-2 w-56 rounded-2xl border-2 border-ink bg-white p-2 shadow-[4px_4px_0_var(--color-ink)]"
        >
          {screens.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-1.5 text-sm font-semibold ${
                pathname === to ? 'bg-butter' : 'hover:bg-paper'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="ml-auto block rounded-pill border-2 border-ink bg-ink px-4 py-2 text-sm font-semibold text-paper"
      >
        {open ? 'Close' : 'All screens'}
      </button>
    </div>
  );
}

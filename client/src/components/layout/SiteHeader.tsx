import { Link } from 'react-router';
import { useAuthStore } from '@/store/auth';
import { buttonClasses } from '../ui/buttonClasses';

/** Notebook-style header: content sits in ruled cells, like the index page of a ledger. */
export function SiteHeader() {
  const loggedIn = useAuthStore((s) => s.status === 'authenticated');
  return (
    <header className="border-b-2 border-ink bg-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] md:grid-cols-[auto_1fr_1fr_auto]">
        <Link
          to="/"
          className="flex items-center gap-2 px-5 py-4 md:border-r-2 md:border-ink"
          aria-label="FlatFit home"
        >
          <Logo />
          <span className="font-display text-[26px] leading-none">FlatFit</span>
        </Link>

        <p className="hidden items-center border-r-2 border-ink px-5 text-sm leading-snug text-ink-soft md:flex">
          Flatmate matching for
          <br />
          people who have to share a kitchen
        </p>

        <p className="hidden items-center border-r-2 border-ink px-5 text-sm leading-snug text-ink-soft md:flex">
          Now matching in every
          <br />
          city and town in India
        </p>

        <div className="flex items-center gap-2 px-4 py-3">
          <span className="hidden sm:contents">
            <a href="#how-it-works" className={buttonClasses('ghost', 'px-3')}>
              How it works
            </a>
          </span>
          {loggedIn ? (
            <Link to="/discover" className={buttonClasses('primary', 'px-5 py-2')}>
              Open FlatFit
            </Link>
          ) : (
            <Link to="/login" className={buttonClasses('outline', 'px-5 py-2')}>
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--color-tomato)" />
      <path d="M14 34 32 18l18 16v16a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2Z" fill="var(--color-paper)" />
      <circle cx="26" cy="38" r="4" fill="var(--color-ink)" />
      <circle cx="38" cy="38" r="4" fill="var(--color-ink)" />
    </svg>
  );
}

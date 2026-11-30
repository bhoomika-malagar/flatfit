import { Link } from 'react-router';
import { useApiHealth } from '@/hooks/useApiHealth';
import { Logo } from './SiteHeader';

export function SiteFooter() {
  return (
    <footer className="bg-paper">
      <div className="mx-auto grid max-w-7xl md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="border-b-2 border-ink px-5 py-8 md:border-r-2 md:border-b-0">
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-display text-2xl">FlatFit</span>
          </div>
          <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-ink-soft">
            Because a bad flatmate can cost you a whole year. Built as a portfolio project.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="border-b-2 border-ink px-5 py-8 text-sm md:border-r-2 md:border-b-0"
        >
          <ul className="space-y-2">
            <li>
              <a className="hover:underline" href="/#how-it-works">
                How it works
              </a>
            </li>
            <li>
              <Link className="hover:underline" to="/signup">
                Take the quiz
              </Link>
            </li>
            <li>
              <Link className="hover:underline" to="/privacy">
                Privacy policy
              </Link>
            </li>
            <li>
              <a className="hover:underline" href="https://github.com/bhoomika-malagar/flatfit">
                Source code on GitHub
              </a>
            </li>
          </ul>
        </nav>

        <div className="px-5 py-8 text-sm">
          <ApiStatus />
          <p className="mt-3 text-ink-soft">© {new Date().getFullYear()} FlatFit</p>
        </div>
      </div>
    </footer>
  );
}

/** Live check that the React app can reach the Express API and Postgres. */
function ApiStatus() {
  const { data, isPending, isError } = useApiHealth();

  const [label, colour] = isPending
    ? ['Checking the API', 'var(--color-butter)']
    : isError
      ? ['API offline', 'var(--color-tomato)']
      : data.database === 'up'
        ? ['API and database online', '#3f9a62']
        : ['API online, database unreachable', 'var(--color-butter)'];

  return (
    <p className="flex items-center gap-2" role="status">
      <span
        aria-hidden="true"
        className="size-2.5 rounded-full border border-ink"
        style={{ background: colour }}
      />
      {label}
    </p>
  );
}

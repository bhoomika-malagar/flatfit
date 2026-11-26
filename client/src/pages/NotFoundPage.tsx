import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/buttonClasses';

export function NotFoundPage() {
  return (
    <main className="grid-paper grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <p className="font-display text-[120px] leading-none">404</p>
        <h1 className="mt-4 font-display text-3xl">This room isn't listed</h1>
        <p className="mt-3 text-ink-soft">The page you followed doesn't exist or has moved.</p>
        <Link to="/" className={buttonClasses('primary', 'mt-8')}>
          Back to the home page
        </Link>
      </div>
    </main>
  );
}

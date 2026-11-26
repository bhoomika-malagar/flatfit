import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { refreshSession } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { Logo } from '../layout/SiteHeader';

/** The hosted preview has no server, so it skips auth and shows every screen. */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

/** On first load, try to restore the session from the refresh cookie. */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!DEMO_MODE) void refreshSession();
  }, []);
  return children;
}

/** Wraps private routes. Guests are sent to /login, then back here after logging in. */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (DEMO_MODE) return <Outlet />;
  if (status === 'checking') return <FullPageLoader />;
  if (status === 'guest') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

/** Wraps /login and /signup: someone already logged in goes straight to the app. */
export function GuestOnly() {
  const status = useAuthStore((s) => s.status);
  if (DEMO_MODE) return <Outlet />;
  if (status === 'checking') return <FullPageLoader />;
  if (status === 'authenticated') return <Navigate to="/discover" replace />;
  return <Outlet />;
}

function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <div className="animate-pulse">
        <Logo size={56} />
      </div>
    </div>
  );
}

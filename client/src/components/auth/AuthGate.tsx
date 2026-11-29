import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { refreshSession } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { Logo } from '../layout/SiteHeader';
import { NotFoundPage } from '@/pages/NotFoundPage';

/** On first load, try to restore the session from the refresh cookie. */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  useEffect(() => {
    void refreshSession();
  }, []);
  return children;
}

/**
 * Wraps private routes. Guests are sent to /login, then back here after logging in.
 * Logged-in people who haven't confirmed their email are sent to /verify-email first.
 */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const emailVerified = useAuthStore((s) => s.user?.emailVerified);
  const location = useLocation();

  if (status === 'checking') return <FullPageLoader />;
  if (status === 'guest') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (!emailVerified) return <Navigate to="/verify-email" replace />;
  return <Outlet />;
}

/** Logged in, verified or not (only the verify-email page uses this). */
export function RequireSession() {
  const status = useAuthStore((s) => s.status);
  if (status === 'checking') return <FullPageLoader />;
  if (status === 'guest') return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Wraps /login and /signup: someone already logged in goes straight to the app. */
export function GuestOnly() {
  const status = useAuthStore((s) => s.status);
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

/**
 * Use inside RequireAuth. Non-admins see a normal 404, so the page doesn't even reveal it exists.
 * This is only for the UI: the real protection is requireRole('ADMIN') on the server.
 */
export function RequireAdmin() {
  const role = useAuthStore((s) => s.user?.role);
  return role === 'ADMIN' ? <Outlet /> : <NotFoundPage />;
}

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

/** Wraps private routes. Guests are sent to /login, then back here after logging in. */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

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

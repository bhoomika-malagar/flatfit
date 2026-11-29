import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useGoogleLogin } from '@/hooks/useAuth';

/**
 * Google's own "Sign in with Google" button (Google Identity Services).
 * Google renders the button; when someone picks an account, Google hands us an
 * ID token, which our server verifies. We never see their Google password.
 *
 * Hidden entirely when VITE_GOOGLE_CLIENT_ID isn't set.
 */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadGoogleScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Google sign-in'));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function GoogleButton({
  intent = 'NEED_ROOM',
  next = '/discover',
  text = 'continue_with',
}: {
  intent?: 'NEED_ROOM' | 'HAVE_ROOM';
  next?: string;
  text?: 'continue_with' | 'signup_with' | 'signin_with';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const google = useGoogleLogin();
  const [error, setError] = useState<string | null>(null);

  // Keep the latest intent/next for Google's callback, which is registered once
  const latest = useRef({ intent, next });
  useEffect(() => {
    latest.current = { intent, next };
  });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: ({ credential }) => {
            google.mutate(
              { credential, intent: latest.current.intent },
              {
                // New accounts go to the quiz; returning people go where they were heading
                onSuccess: (r) =>
                  navigate(r.isNew ? '/onboarding' : latest.current.next, { replace: true }),
                onError: (err) => setError(err.message),
              },
            );
          },
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: ref.current.offsetWidth || 360,
        });
      })
      .catch(() => setError('Google sign-in is unavailable right now'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- render Google's button once
  }, []);

  if (!CLIENT_ID) return null;
  return (
    <div>
      <div ref={ref} className="flex min-h-11 w-full justify-center" />
      {google.isPending && (
        <p className="mt-2 text-center text-sm text-ink-soft">Signing you in…</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-center text-sm font-semibold text-tomato-deep">
          {error}
        </p>
      )}
      <div className="my-6 flex items-center gap-3 text-sm text-ink-soft" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/20" />
        or with email
        <span className="h-px flex-1 bg-ink/20" />
      </div>
    </div>
  );
}

import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Logo } from '@/components/layout/SiteHeader';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { FLATS, FLATS_ORDER } from '@/lib/flats';

/** Split layout: brand panel on the left, form on the right. */
function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r-2 border-ink bg-cobalt p-10 text-paper lg:flex">
        <Link to="/" className="flex items-center gap-2">
          <Logo size={34} />
          <span className="font-display text-[26px]">FlatFit</span>
        </Link>

        <div className="flex gap-2" aria-hidden="true">
          {FLATS_ORDER.map((k, i) => (
            <span
              key={k}
              className="grid aspect-[3/4] flex-1 place-items-center rounded-2xl border-2 border-ink text-[64px] font-black"
              style={{
                background: FLATS[k].color,
                color: FLATS[k].ink,
                fontStretch: '125%',
                transform: `rotate(${[-4, 2, -1, 3, -2][i]}deg)`,
              }}
            >
              {FLATS[k].letter}
            </span>
          ))}
        </div>

        <blockquote className="max-w-[34ch]">
          <p className="font-display text-[30px] leading-tight">
            “We spent three months choosing a phone and one call choosing a flatmate.”
          </p>
          <footer className="mt-3 text-sm text-paper/80">Every hostel WhatsApp group, ever</footer>
        </blockquote>
      </aside>

      <main className="grid-paper flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 flex items-center gap-2 lg:hidden">
            <Logo size={30} />
            <span className="font-display text-2xl">FlatFit</span>
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = input.id ?? input.name;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={`w-full rounded-xl border-2 bg-white px-4 py-3 text-[15px] outline-none transition-shadow focus:shadow-[0_0_0_3px_var(--color-sky)] ${
          error ? 'border-tomato' : 'border-ink'
        }`}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...input}
      />
      {(error || hint) && (
        <p
          id={`${id}-note`}
          className={`mt-1.5 text-sm ${error ? 'text-tomato-deep' : 'text-ink-soft'}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string>();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    // Stage 1 replaces this with POST /api/auth/login
    if (!String(data.get('email')).includes('@')) {
      setError('Enter the email you signed up with, like name@example.com');
      return;
    }
    navigate('/discover');
  }

  return (
    <AuthLayout>
      <h1 className="font-display text-[44px] leading-none">Welcome back</h1>
      <p className="mt-3 text-ink-soft">Log in to see your matches and messages.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" error={error} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <div className="flex justify-end">
          <a href="#" className="text-sm font-semibold underline-offset-4 hover:underline">
            Forgot password?
          </a>
        </div>
        <button className={buttonClasses('primary', 'w-full')}>Log in</button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        New to FlatFit?{' '}
        <Link to="/signup" className="font-semibold text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const [intent, setIntent] = useState<'need' | 'have'>('need');

  return (
    <AuthLayout>
      <h1 className="font-display text-[44px] leading-none">Create your account</h1>
      <p className="mt-3 text-ink-soft">
        Then a three-minute quiz, and you'll see your first matches.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate('/onboarding'); // Stage 1: POST /api/auth/register
        }}
        className="mt-8 space-y-5"
      >
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">What are you looking for?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['need', 'A room or flatmate', 'I need a place'],
                ['have', 'Someone for my room', 'I have a place'],
              ] as const
            ).map(([value, title, sub]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl border-2 border-ink p-3 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt ${
                  intent === value ? 'bg-butter' : 'bg-white hover:bg-paper-deep'
                }`}
              >
                <input
                  type="radio"
                  name="intent"
                  value={value}
                  checked={intent === value}
                  onChange={() => setIntent(value)}
                  className="sr-only"
                />
                <span className="block font-semibold">{title}</span>
                <span className="text-sm text-ink-soft">{sub}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Full name" name="name" autoComplete="name" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with one number"
        />
        <button className={buttonClasses('primary', 'w-full')}>Create account</button>
        <p className="text-center text-xs leading-relaxed text-ink-soft">
          We never show your phone number or email to other people.
        </p>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

import type { ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  useForm,
  useWatch,
  type FieldValues,
  type Path,
  type UseFormSetError,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Logo } from '@/components/layout/SiteHeader';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { Field } from '@/components/ui/Field';
import { FLATS, FLATS_ORDER } from '@/lib/flats';
import { ApiRequestError } from '@/lib/api';
import { loginSchema, signupSchema, type LoginValues, type SignupValues } from '@/lib/validation';
import { useLogin, useSignup } from '@/hooks/useAuth';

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

/**
 * Puts server errors where the user will see them:
 * field errors from the API (400) go under the matching input,
 * anything else becomes a message at the top of the form.
 */
function applyServerError<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>) {
  if (err instanceof ApiRequestError && err.details) {
    for (const [field, messages] of Object.entries(err.details)) {
      setError(field as Path<T>, { message: messages[0] });
    }
    return;
  }
  if (err instanceof ApiRequestError && err.code === 'CONFLICT') {
    setError('email' as Path<T>, { message: err.message });
    return;
  }
  setError('root' as Path<T>, {
    message: err instanceof Error ? err.message : 'Something went wrong. Try again.',
  });
}

function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border-2 border-tomato bg-tomato/10 px-4 py-3 text-sm font-semibold"
    >
      {message}
    </p>
  );
}

/** Only allow redirects inside the app (an open redirect could send users to a phishing site). */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/discover';
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      applyServerError(err, setError);
    }
  });

  return (
    <AuthLayout>
      <h1 className="font-display text-[44px] leading-none">Welcome back</h1>
      <p className="mt-3 text-ink-soft">Log in to see your matches and messages.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <FormAlert message={errors.root?.message} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <button disabled={isSubmitting} className={buttonClasses('primary', 'w-full')}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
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
  const [params] = useSearchParams();
  const signup = useSignup();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { intent: params.get('intent') === 'have-room' ? 'HAVE_ROOM' : 'NEED_ROOM' },
  });
  const intent = useWatch({ control, name: 'intent' });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await signup.mutateAsync(values);
      navigate('/onboarding', { replace: true });
    } catch (err) {
      applyServerError(err, setError);
    }
  });

  return (
    <AuthLayout>
      <h1 className="font-display text-[44px] leading-none">Create your account</h1>
      <p className="mt-3 text-ink-soft">
        Then a three-minute quiz, and you'll see your first matches.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <FormAlert message={errors.root?.message} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">What are you looking for?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['NEED_ROOM', 'A room or flatmate', 'I need a place'],
                ['HAVE_ROOM', 'Someone for my room', 'I have a place'],
              ] as const
            ).map(([value, title, sub]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl border-2 border-ink p-3 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt ${
                  intent === value ? 'bg-butter' : 'bg-white hover:bg-paper-deep'
                }`}
              >
                <input type="radio" value={value} className="sr-only" {...register('intent')} />
                <span className="block font-semibold">{title}</span>
                <span className="text-sm text-ink-soft">{sub}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with one number"
          error={errors.password?.message}
          {...register('password')}
        />
        <button disabled={isSubmitting} className={buttonClasses('primary', 'w-full')}>
          {isSubmitting ? 'Creating your account…' : 'Create account'}
        </button>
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

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Logo } from '@/components/layout/SiteHeader';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { Field } from '@/components/ui/Field';
import { CityPicker } from '@/components/ui/CityPicker';
import { checkUpcoming, dateLimits } from '@/lib/dates';
import { findContactInfo, CONTACT_INFO_MESSAGE } from '@/lib/safety';
import { FLATS } from '@/lib/flats';
import { BUDGETS, QUESTIONS, type Profile, type ProfileInput } from '@/lib/profile';
import { ApiRequestError } from '@/lib/api';
import { useMyProfile, useSaveProfile } from '@/hooks/useProfile';

type Answers = Record<string, string | number>;

/** Turn a saved profile back into quiz answers, so retaking the quiz starts pre-filled. */
function answersFrom(p: Profile): Answers {
  const budget = BUDGETS.find((b) => b.min === p.budgetMin && b.max === p.budgetMax) ?? BUDGETS[1]!;
  const a: Answers = { budget: budget.value };
  for (const q of QUESTIONS) if (q.field !== 'budget') a[q.field] = p[q.field] as string | number;
  return a;
}

const detailsSchema = z.object({
  age: z
    .string()
    .regex(/^\d{1,2}$/, 'Enter your age in years')
    .refine((v) => Number(v) >= 18, 'You need to be 18 or older'),
  occupation: z.string().trim().min(2, 'Tell people what you do'),
  areas: z.string().trim(),
  moveInDate: z.string().superRefine((v, ctx) => {
    const problem = checkUpcoming(v);
    if (problem) ctx.addIssue({ code: 'custom', message: problem });
  }),
  bio: z
    .string()
    .trim()
    .max(500, 'Keep it under 500 characters')
    .refine((v) => !findContactInfo(v), CONTACT_INFO_MESSAGE),
});
type Details = z.infer<typeof detailsSchema>;

/**
 * The lifestyle quiz: one question per screen, then a short details form.
 * Saved with PUT /api/profiles/me, so retaking it replaces the old answers.
 */
export function OnboardingPage() {
  const { data: existing, isPending } = useMyProfile();
  // Wait for the saved profile first, so the quiz can start pre-filled
  if (isPending) return <div className="grid min-h-dvh place-items-center">Loading…</div>;
  return <Quiz existing={existing ?? null} />;
}

function Quiz({ existing }: { existing: Profile | null }) {
  const navigate = useNavigate();
  const save = useSaveProfile();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(() => (existing ? answersFrom(existing) : {}));

  const total = QUESTIONS.length + 1; // + details step
  const isDetails = step === QUESTIONS.length;
  const q = QUESTIONS[step];
  const meta = q && q.dimension !== 'basics' ? FLATS[q.dimension] : null;
  const progress = ((step + (q && answers[q.field] !== undefined ? 1 : 0)) / total) * 100;

  return (
    <div
      className="flex min-h-dvh flex-col transition-colors duration-300"
      style={{
        background: meta ? `color-mix(in srgb, ${meta.color} 22%, var(--color-paper))` : undefined,
      }}
    >
      <header className="flex items-center justify-between border-b-2 border-ink bg-paper px-5 py-3">
        <Link to="/" className="flex items-center gap-2">
          <Logo size={28} />
          <span className="font-display text-xl">FlatFit</span>
        </Link>
        <p className="text-sm font-semibold tabular-nums">
          {isDetails ? 'Last step' : `Question ${step + 1} of ${QUESTIONS.length}`}
        </p>
      </header>

      <div
        className="h-2 bg-paper-deep"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Quiz progress"
      >
        <div
          className="h-full bg-tomato transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-12">
        {isDetails ? (
          <DetailsStep
            existing={existing}
            saving={save.isPending}
            onBack={() => setStep((s) => s - 1)}
            onSubmit={async (details, setServerError) => {
              const budget = BUDGETS.find((b) => b.value === answers.budget)!;
              const { budget: _b, ...rest } = answers;
              const input = {
                ...rest,
                budgetMin: budget.min,
                budgetMax: budget.max,
                age: Number(details.age),
                occupation: details.occupation,
                bio: details.bio,
                moveInDate: details.moveInDate,
                areas: details.areas
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              } as ProfileInput;
              try {
                await save.mutateAsync(input);
                navigate('/discover', { replace: true });
              } catch (err) {
                setServerError(
                  err instanceof ApiRequestError ? err.message : 'Could not save. Try again.',
                );
              }
            }}
          />
        ) : (
          q && (
            <>
              <div className="flex items-center gap-3">
                {meta ? (
                  <>
                    <span
                      className="grid size-12 place-items-center rounded-xl border-2 border-ink text-2xl font-black"
                      style={{ background: meta.color, color: meta.ink, fontStretch: '125%' }}
                      aria-hidden="true"
                    >
                      {meta.letter}
                    </span>
                    <span className="font-semibold">{meta.name}</span>
                  </>
                ) : (
                  <span className="rounded-md bg-sky px-3 py-1 text-sm font-semibold">
                    The basics
                  </span>
                )}
              </div>

              <fieldset key={q.field} className="mt-6">
                <legend className="font-display text-[clamp(30px,4.4vw,48px)] leading-[1.08]">
                  {q.prompt}
                </legend>
                {q.help && <p className="mt-3 text-ink-soft">{q.help}</p>}

                {q.field === 'city' ? (
                  <div className="mt-8">
                    <CityPicker
                      label="Your city"
                      showPopular
                      value={String(answers.city ?? '')}
                      onChange={(city) =>
                        setAnswers(({ city: _old, ...rest }) => (city ? { ...rest, city } : rest))
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-8 grid gap-3">
                    {q.options.map((o, i) => {
                      const selected = answers[q.field] === o.value;
                      return (
                        <label
                          key={o.value}
                          className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-ink px-5 py-4 text-[17px] transition-[background-color,transform] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt active:translate-y-px ${
                            selected ? 'bg-ink text-paper' : 'bg-white hover:bg-paper'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.field}
                            checked={selected}
                            onChange={() => setAnswers((a) => ({ ...a, [q.field]: o.value }))}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`grid size-8 shrink-0 place-items-center rounded-lg border-2 text-sm font-bold ${
                              selected ? 'border-paper' : 'border-ink'
                            }`}
                          >
                            {String.fromCharCode(65 + i)}
                          </span>
                          {o.label}
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>

              <div className="mt-auto flex items-center justify-between pt-12">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                  className={buttonClasses('ghost')}
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={answers[q.field] === undefined}
                  onClick={() => setStep((s) => s + 1)}
                  className={buttonClasses('primary')}
                >
                  Next question
                </button>
              </div>
            </>
          )
        )}
      </main>
    </div>
  );
}

function DetailsStep({
  existing,
  saving,
  onBack,
  onSubmit,
}: {
  existing: Profile | null;
  saving: boolean;
  onBack: () => void;
  onSubmit: (d: Details, setServerError: (m: string) => void) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Details>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      age: existing ? String(existing.age) : '',
      occupation: existing?.occupation ?? '',
      areas: existing?.areas.join(', ') ?? '',
      moveInDate: existing?.moveInDate.slice(0, 10) ?? '',
      bio: existing?.bio ?? '',
    },
  });

  return (
    <form
      onSubmit={handleSubmit((d) => onSubmit(d, (message) => setError('root', { message })))}
      className="space-y-5"
      noValidate
    >
      <h1 className="font-display text-[clamp(30px,4.4vw,48px)] leading-[1.08]">
        A little about you
      </h1>
      <p className="text-ink-soft">This is what people see on your card, next to your score.</p>

      {errors.root && (
        <p
          role="alert"
          className="rounded-xl border-2 border-tomato bg-tomato/10 px-4 py-3 text-sm font-semibold"
        >
          {errors.root.message}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Age"
          type="number"
          inputMode="numeric"
          error={errors.age?.message}
          {...register('age')}
        />
        <Field
          label="When do you want to move in?"
          type="date"
          {...dateLimits()}
          error={errors.moveInDate?.message}
          {...register('moveInDate')}
        />
      </div>
      <Field
        label="What do you do?"
        placeholder="e.g. Product designer, or MBA student"
        error={errors.occupation?.message}
        {...register('occupation')}
      />
      <Field
        label="Areas you'd like to live in"
        placeholder="e.g. near the metro, close to my office"
        hint="Separate with commas"
        error={errors.areas?.message}
        {...register('areas')}
      />
      <div>
        <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold">
          A line or two about you
        </label>
        <textarea
          id="bio"
          rows={4}
          placeholder="Early riser, gym at 7, chai at 8. Quiet on weekdays, movie night on Fridays."
          className="w-full rounded-xl border-2 border-ink bg-white px-4 py-3"
          {...register('bio')}
        />
        <p className="mt-1.5 text-sm text-ink-soft">
          Keep phone numbers and UPI IDs out of it. You can share those in chat once you match.
        </p>
        {errors.bio && <p className="mt-1.5 text-sm text-tomato-deep">{errors.bio.message}</p>}
      </div>

      <div className="flex items-center justify-between pt-6">
        <button type="button" onClick={onBack} className={buttonClasses('ghost')}>
          Back
        </button>
        <button disabled={saving} className={buttonClasses('primary')}>
          {saving ? 'Saving…' : 'See my matches'}
        </button>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Logo } from '@/components/layout/SiteHeader';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { FLATS, type FlatsKey } from '@/lib/flats';

type Question = {
  id: string;
  dimension: FlatsKey | 'basics';
  prompt: string;
  help?: string;
  options: string[];
};

/**
 * The lifestyle quiz: 12 questions grouped by FLATS.
 * In Stage 2 the answers are saved to LifestylePrefs via PUT /api/profiles/me/lifestyle.
 */
const questions: Question[] = [
  {
    id: 'city',
    dimension: 'basics',
    prompt: 'Which city are you moving in?',
    options: ['Hubli', 'Dharwad', 'Bengaluru', 'Pune'],
  },
  {
    id: 'budget',
    dimension: 'basics',
    prompt: 'What can you spend on rent each month?',
    help: 'Your share only, not the whole flat.',
    options: ['Under ₹6,000', '₹6,000–9,000', '₹9,000–12,000', '₹12,000+'],
  },
  {
    id: 'food',
    dimension: 'food',
    prompt: 'What can be cooked in your kitchen?',
    options: ['Vegetarian only', 'Veg, and eggs are fine', 'Anything goes'],
  },
  {
    id: 'cooking',
    dimension: 'food',
    prompt: 'How often do you cook?',
    options: ['Most days', 'A few times a week', 'Almost never, Swiggy is my kitchen'],
  },
  {
    id: 'sleep',
    dimension: 'lights',
    prompt: 'When do you usually fall asleep on weeknights?',
    options: ['Before 11 pm', '11 pm to 1 am', 'After 1 am', 'Depends on my shift'],
  },
  {
    id: 'wfh',
    dimension: 'lights',
    prompt: 'Do you work or study from home?',
    options: ['Every day', 'A few days a week', 'Rarely'],
  },
  {
    id: 'smoking',
    dimension: 'air',
    prompt: 'Smoking in the flat?',
    options: ['Never', 'Balcony only', 'I don’t mind'],
  },
  {
    id: 'drinking',
    dimension: 'air',
    prompt: 'Drinking at home?',
    options: ['Not at all', 'Occasionally is fine', 'No problem'],
  },
  {
    id: 'dishes',
    dimension: 'tidiness',
    prompt: 'When do dirty dishes get washed?',
    options: ['Right after eating', 'The same night', 'Next day', 'When we run out of plates'],
  },
  {
    id: 'cleaning',
    dimension: 'tidiness',
    prompt: 'How should cleaning be split?',
    options: ['A fixed weekly chart', 'Hire a maid and split it', 'Whoever notices, cleans'],
  },
  {
    id: 'guests',
    dimension: 'social',
    prompt: 'How often do friends come over?',
    options: ['Rarely', 'Once or twice a month', 'Most weekends', 'Our place is the hangout'],
  },
  {
    id: 'pets',
    dimension: 'social',
    prompt: 'Pets?',
    options: ['I have one', 'Happy to live with one', 'Prefer no pets', 'Allergic'],
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const q = questions[step]!;
  const meta = q.dimension === 'basics' ? null : FLATS[q.dimension];
  const isLast = step === questions.length - 1;
  const progress = ((step + (answers[q.id] ? 1 : 0)) / questions.length) * 100;

  function choose(option: string) {
    setAnswers((a) => ({ ...a, [q.id]: option }));
  }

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
          Question {step + 1} of {questions.length}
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
            <span className="rounded-md bg-sky px-3 py-1 text-sm font-semibold">The basics</span>
          )}
        </div>

        <fieldset key={q.id} className="mt-6">
          <legend className="font-display text-[clamp(30px,4.4vw,48px)] leading-[1.08]">
            {q.prompt}
          </legend>
          {q.help && <p className="mt-3 text-ink-soft">{q.help}</p>}

          <div className="mt-8 grid gap-3">
            {q.options.map((o, i) => {
              const selected = answers[q.id] === o;
              return (
                <label
                  key={o}
                  className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-ink px-5 py-4 text-[17px] transition-[background-color,transform] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt active:translate-y-px ${
                    selected ? 'bg-ink text-paper' : 'bg-white hover:bg-paper'
                  }`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={o}
                    checked={selected}
                    onChange={() => choose(o)}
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
                  {o}
                </label>
              );
            })}
          </div>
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
            disabled={!answers[q.id]}
            onClick={() => (isLast ? navigate('/discover') : setStep((s) => s + 1))}
            className={buttonClasses('primary')}
          >
            {isLast ? 'See my matches' : 'Next question'}
          </button>
        </div>
      </main>
    </div>
  );
}
